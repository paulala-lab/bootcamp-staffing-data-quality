import { useEffect, useRef } from 'react';
import { freshness, type RankedPerson } from './match';
import { LEVEL_LABEL, type Level, type SkillRow } from './profile';

interface Props {
  entry: RankedPerson;
  asked: boolean;
  onNudge: () => void;
  onClose: () => void;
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

/** The person's full profile for one role, as a modal dialog. */
export default function ProfileDialog({ entry, asked, onNudge, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const { person: p, result: r } = entry;
  const f = freshness(p);
  const forRole = new Set(r.skills.map((s) => s.skill));
  // Everything they can do, strongest first; skills this role needs first within a level.
  const allSkills = [...p.skills].sort(
    (a, b) => (p.level[b] ?? 2) - (p.level[a] ?? 2) || Number(forRole.has(b)) - Number(forRole.has(a)),
  );
  const wantsToLearn = [
    ...new Set([...p.growthGoals, ...Object.keys(p.interest).filter((k) => p.interest[k] === 3)]),
  ].filter((k) => !p.skills.includes(k) && !p.languages.includes(k));
  const growthSkills = r.skills.filter((s) => s.verdict === 'grow').map((s) => s.skill);
  const goals = [...r.goals];
  const goalsHit = goals.filter((g) => g.strength !== 'none').length;
  const otherProjects = p.projects.filter((x) => !r.relevantProjects.includes(x));

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="profile"
      aria-labelledby="profile-name"
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog element itself.
        if (e.target === ref.current) ref.current?.close();
      }}
    >
      <div className="profile-in">
        <header className="profile-head">
          <div>
            <h2 id="profile-name">{p.name}</h2>
            <p className="t">
              {p.title} · {p.location} · {p.years} yrs · {p.languages.join(', ')}
            </p>
          </div>
          <button className="close" aria-label="Close" onClick={() => ref.current?.close()}>
            ×
          </button>
        </header>

        <div className="meta">
          <span className={`pill fit-${r.fit}`}>
            {r.fit === 'ready' ? 'Ready now' : r.fit === 'growth' ? 'Growth opportunity' : 'Partial fit'}
          </span>
          <span className={`pill status-pill ${r.status.kind}`}>{r.status.text}</span>
          {r.status.kind === 'project' && <span className="pill">{r.availability}</span>}
          <span className="pill">{p.capacity}% capacity</span>
        </div>

        <p className="bio">{p.bio}</p>

        {r.fit === 'growth' && growthSkills.length > 0 && (
          <p className="callout">
            New to {growthSkills.join(' and ')} but keen to build it. A good chance to learn: best paired with someone
            senior on the team.
          </p>
        )}

        <section>
          <h3>
            All skills <small>{allSkills.length} skills · highlighted ones this role needs</small>
          </h3>
          <ul className="all-skills">
            {allSkills.map((k) => {
              const lv = p.level[k] ?? 2;
              return (
                <li key={k} className={`pill${forRole.has(k) ? ' for-role' : ''}`}>
                  {k} <small>· {LEVEL_LABEL[lv]}</small>
                </li>
              );
            })}
            {p.languages.map((k) => (
              <li key={k} className={`pill lang${forRole.has(k) ? ' for-role' : ''}`}>
                {k}
              </li>
            ))}
          </ul>
          {wantsToLearn.length > 0 && (
            <>
              <h4 className="learn-h">Wants to learn</h4>
              <ul className="all-skills">
                {wantsToLearn.map((k) => (
                  <li key={k} className={`pill sk-grow${forRole.has(k) ? ' for-role' : ''}`}>
                    ↑ {k}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {r.skills.length > 0 && (
          <section>
            <h3>Skill and interest for this role</h3>
            <table className="skills">
              <thead>
                <tr>
                  <th scope="col">Skill</th>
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
                      <Dots value={s.level} kind="skill" label={`Skill: ${s.level ? LEVEL_LABEL[s.level] : 'none'}`} />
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
          </section>
        )}

        <section>
          <h3>
            Personal goals{' '}
            <small>{goalsHit ? `${goalsHit} of ${goals.length} fit this role` : 'none fit this role'}</small>
          </h3>
          <ul className="goals">
            {goals.map((g) => (
              <li key={g.goal.text} className={g.strength === 'none' ? 'off' : 'hit'}>
                <div>
                  {g.goal.text}
                  {g.why && <p>{g.why}</p>}
                </div>
                <span className="pill">
                  {g.strength === 'strong' ? 'Strong fit' : g.strength === 'fits' ? 'Fits' : 'Not in this role'}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3>Past projects</h3>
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
        </section>

        <footer className="meta">
          <span className={`pill ${f.level === 'neutral' ? '' : f.level}`}>{f.label}</span>
          {f.level === 'stale' && (
            <button className="nudge" disabled={asked} onClick={onNudge}>
              {asked ? 'Update requested' : 'Ask to update'}
            </button>
          )}
          {p.alsoProposedFor && <span className="pill busy">Also proposed for {p.alsoProposedFor}</span>}
        </footer>
      </div>
    </dialog>
  );
}
