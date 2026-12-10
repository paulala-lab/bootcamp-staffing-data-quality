import { useEffect, useRef, useState } from 'react';
import { freshness, type RankedPerson } from './match';
import { LEVEL_LABEL, type Level, type SkillRow } from './profile';
import { categorize } from './skills';

interface Props {
  entry: RankedPerson;
  asked: boolean;
  onNudge: () => void;
  onClose: () => void;
  /** Opened from the published page's learning opportunities: the skill this person wants to learn here. */
  learning?: string;
}

const VERDICT: Record<SkillRow['verdict'], string> = {
  strong: 'Strong',
  solid: 'Solid',
  grow: 'Chance to grow',
  transfer: 'Transferable',
  gap: 'Gap',
};

const INTEREST_LABEL: Record<Level, string> = { 1: 'low', 2: 'medium', 3: 'high' };

function Dots({ value, kind, label }: { value: number; kind: 'skill' | 'interest'; label: string }) {
  return (
    <span className={`dots ${kind}`} role="img" aria-label={label}>
      {[1, 2, 3].map((n) => (
        <b key={n} className={n <= value ? 'on' : ''} />
      ))}
      <small>{label.split(': ')[1]}</small>
    </span>
  );
}

/** How many strongest skills show before "Show all". */
const STRONGEST_SHOWN = 8;

/** The person's full profile for one role, as a modal dialog, grouped: this role, skills, goals, experience. */
export default function ProfileDialog({ entry, asked, onNudge, onClose, learning }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [allStrong, setAllStrong] = useState(false);
  const [stuck, setStuck] = useState(false);
  const { person: p, result: r } = entry;
  const f = freshness(p);
  const lvl = (k: string) => p.level[k] ?? 2;
  const forRole = new Set(r.skills.map((s) => s.skill));
  // Expert and solid skills, expert first; within a level, the ones this role needs first.
  const strongest = p.skills
    .filter((k) => lvl(k) >= 2)
    .sort((a, b) => lvl(b) - lvl(a) || Number(forRole.has(b)) - Number(forRole.has(a)));
  const categories = categorize(p.skills);
  const wantsToLearn = [
    ...new Set([...p.growthGoals, ...Object.keys(p.interest).filter((k) => p.interest[k] === 3)]),
  ].filter((k) => !p.skills.includes(k) && !p.languages.includes(k));
  const growthSkills = r.skills.filter((s) => s.level <= 1 && s.interest === 3).map((s) => s.skill);
  const goalsHit = r.goals.filter((g) => g.strength !== 'none');
  const goalsOther = r.goals.filter((g) => g.strength === 'none');
  const otherProjects = p.projects.filter((x) => !r.relevantProjects.includes(x));

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const pill = (k: string) => (
    <li key={k} className={`pill${forRole.has(k) ? ' for-role' : ''}`}>
      {k}
      {lvl(k) !== 2 && <small> · {LEVEL_LABEL[lvl(k) as Level]}</small>}
    </li>
  );

  return (
    <dialog
      ref={ref}
      className="profile"
      // A line under the sticky header once the profile has scrolled under it.
      onScroll={(e) => setStuck(e.currentTarget.scrollTop > 0)}
      aria-labelledby="profile-name"
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog element itself.
        if (e.target === ref.current) ref.current?.close();
      }}
    >
      <div className="profile-in">
        <header className={`profile-head${stuck ? ' stuck' : ''}`}>
          <div>
            <p className={`status ${r.status.kind}`}>
              {r.status.text}
              {r.status.kind === 'project' && <span> · {r.availability}</span>}
            </p>
            <h2 id="profile-name">{p.name}</h2>
            <p className="t">
              {p.title} · {p.location} · {p.years} yrs · {p.languages.join(', ')} · {p.capacity}% capacity
            </p>
          </div>
          <button className="close" aria-label="Close" onClick={() => ref.current?.close()}>
            ×
          </button>
        </header>
        <p className="bio">{p.bio}</p>
        {learning && (
          <p className="callout learn-callout">
            <b>↑ Learning opportunity:</b> wants to learn {learning}, and this project needs it. A good way in, best
            paired with someone senior on the team.
          </p>
        )}

        <section className="panel">
          <h3 className="panel-h">
            For this role{' '}
            <span className={`pill fit-${r.fit}`}>
              {r.fit === 'ready' ? 'Ready now' : r.fit === 'growth' ? 'Growth opportunity' : 'Partial fit'}
            </span>
          </h3>
          <div className="panel-b">
            {growthSkills.length > 0 && !learning && (
              <p className="callout">
                New to {growthSkills.join(' and ')} but keen to build it. A good chance to learn: best paired with
                someone senior on the team.
              </p>
            )}
            {r.skills.length > 0 && (
              <table className="skills">
                <thead>
                  <tr>
                    <th scope="col">Skill the role needs</th>
                    <th scope="col">Skill level</th>
                    <th scope="col">Interest</th>
                    <th scope="col">
                      <span className="sr-only">Verdict</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {r.skills.map((s) => (
                    <tr key={s.skill}>
                      <th scope="row">
                        {s.skill}
                        {!s.mustHave && <small> nice-to-have</small>}
                      </th>
                      <td>
                        <Dots
                          value={s.level}
                          kind="skill"
                          label={`Skill: ${s.level ? LEVEL_LABEL[s.level] : 'none'}`}
                        />
                      </td>
                      <td>
                        <Dots value={s.interest} kind="interest" label={`Interest: ${INTEREST_LABEL[s.interest]}`} />
                      </td>
                      <td>
                        <span className={`pill v-${s.verdict}`}>{VERDICT[s.verdict]}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {goalsHit.length > 0 && (
              <>
                <h4 className="sub-h">Personal goals this role helps</h4>
                <ul className="goals">
                  {goalsHit.map((g) => (
                    <li key={g.goal.text} className="hit">
                      <div>
                        {g.goal.text}
                        {g.why && <p>{g.why}</p>}
                      </div>
                      <span className="pill">{g.strength === 'strong' ? 'Strong fit' : 'Fits'}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>

        <section className="panel">
          <h3 className="panel-h">
            Skills{' '}
            <small>
              {p.skills.length} skills in {categories.length} categories · green ones this role needs
            </small>
          </h3>
          <div className="panel-b skills-b">
            <div className="strongest">
              <h4 className="sub-h">Strongest skills</h4>
              <ul className="all-skills">{(allStrong ? strongest : strongest.slice(0, STRONGEST_SHOWN)).map(pill)}</ul>
              {strongest.length > STRONGEST_SHOWN && (
                <button className="linkish" aria-expanded={allStrong} onClick={() => setAllStrong(!allStrong)}>
                  {allStrong ? 'Show fewer' : `Show all ${strongest.length}`}
                </button>
              )}
            </div>
            {categories.map((c) => (
              <div className="cat" key={c.category}>
                <h4 className="cat-h">
                  {c.category} <small>{c.count}</small>
                </h4>
                {c.groups.map((g) => (
                  <div className="cat-g" key={g.name}>
                    {c.groups.length > 1 || g.name !== c.category ? (
                      <h5>
                        {g.name} <small>{g.skills.length}</small>
                      </h5>
                    ) : null}
                    <ul className="all-skills">{g.skills.map(pill)}</ul>
                  </div>
                ))}
              </div>
            ))}
            {wantsToLearn.length > 0 && (
              <div className="cat learn">
                <h4 className="cat-h">
                  Wants to learn <small>{wantsToLearn.length}</small>
                </h4>
                <div className="cat-g">
                  <ul className="all-skills">
                    {wantsToLearn.map((k) => (
                      <li key={k} className={`pill sk-grow${forRole.has(k) ? ' for-role' : ''}${k === learning ? ' learn-hit' : ''}`}>
                        ↑ {k}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </section>

        {goalsOther.length > 0 && (
          <section className="panel">
            <h3 className="panel-h">
              Other personal goals <small>{goalsOther.length}</small>
            </h3>
            <div className="panel-b">
              <ul className="goals">
                {goalsOther.map((g) => (
                  <li key={g.goal.text} className="off">
                    <div>{g.goal.text}</div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <section className="panel">
          <h3 className="panel-h">
            Past projects <small>{p.projects.length}</small>
          </h3>
          <div className="panel-b">
            <ul className="projects">
              {r.relevantProjects.map((x) => (
                <li key={x.name} className="hit">
                  <b>{x.name}</b> · {x.domain} · {x.year} · {x.role}
                  <span className="pill">Relevant</span>
                </li>
              ))}
              {otherProjects.map((x) => (
                <li key={x.name}>
                  {x.name} · {x.domain} · {x.year} · {x.role}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <footer className="profile-foot">
          <div className="meta">
            <span className={`pill ${f.level === 'neutral' ? '' : f.level}`}>{f.label}</span>
            {p.alsoProposedFor && <span className="pill busy">Also proposed for {p.alsoProposedFor}</span>}
          </div>
          {f.level === 'stale' && (
            <button className="ask-update" disabled={asked} onClick={onNudge}>
              {asked ? '✓ Update requested' : `Ask ${p.name.split(' ')[0]} to update`}
            </button>
          )}
        </footer>
      </div>
    </dialog>
  );
}
