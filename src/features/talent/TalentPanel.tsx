import { useMemo, useState } from 'react';
import { freshness, groupFor, monthsOld, pctFor, type RankMode, type RankedPerson } from './match';
import type { Priority, SkillRow, TalentMatch } from './profile';
import ProfileDialog from './ProfileDialog';
import ProfileQuality from './ProfileQuality';
import TalentSummary from './TalentSummary';
import './talent.css';

interface Props {
  step: 1 | 2 | 3;
  ranked: RankedPerson[];
  /** Every open role's ranking, for the overview. */
  rankings: RankedPerson[][];
  /** Role labels; tabs appear when there are several. */
  roles: string[];
  active: number;
  onPick: (i: number) => void;
  nudged: string[];
  onNudge: (name: string) => void;
}

const MODES: { id: RankMode; label: string; hint: string }[] = [
  {
    id: 'balanced',
    label: 'Balanced',
    hint: 'People on the bench with matching skills first, then people who want to grow in this.',
  },
  {
    id: 'fit',
    label: 'Fit now',
    hint: 'People on the bench with matching skills first, then the best skill match.',
  },
  {
    id: 'growth',
    label: 'Growth',
    hint: 'People who want to grow in this first, for when there is room to develop someone.',
  },
];

/** Headings for the priority groups, in the order a mode puts them. */
const GROUP_LABEL: Record<RankMode, Record<Priority, string>> = {
  balanced: {
    0: 'On the bench, with matching skills',
    1: 'Want to grow in this',
    2: 'Other matches',
  },
  fit: { 0: 'On the bench, with matching skills', 1: '', 2: 'Other matches' },
  growth: {
    0: 'Want to grow in this',
    1: 'On the bench, with matching skills',
    2: 'Other matches',
  },
};

export const FIT_LABEL: Record<TalentMatch['fit'], string> = {
  ready: 'Ready now',
  growth: 'Growth fit',
  partial: 'Partial fit',
};

/** The role's skills this person brings, as pills: matches first, then transferable, then ones they want to grow in. */
function SkillPills({ result: r }: { result: TalentMatch }) {
  const order: SkillRow['verdict'][] = ['strong', 'solid', 'transfer', 'grow'];
  // New to a skill but keen on it reads as growth, even when a related skill also transfers.
  const shown = r.skills
    .map((s) => (s.level <= 1 && s.interest === 3 ? { ...s, verdict: 'grow' as const } : s))
    .filter((s) => order.includes(s.verdict))
    .sort((a, b) => order.indexOf(a.verdict) - order.indexOf(b.verdict) || Number(b.mustHave) - Number(a.mustHave));
  const capacity = r.reasons.find((x) => x.kind === 'no' && /capacity/.test(x.text));
  if (!shown.length && !capacity) return <span className="none">None of the role's skills yet</span>;
  return (
    <ul className="skill-pills" aria-label="Skills for this role">
      {shown.map((s) => (
        <li key={s.skill} className={`pill sk-${s.verdict}`}>
          {s.verdict === 'grow' ? '↑ ' : s.verdict === 'transfer' ? '↔ ' : ''}
          {s.skill}
          {s.verdict === 'strong' && <small> · expert</small>}
          {s.verdict === 'grow' && <small> · wants to grow</small>}
          {s.verdict === 'transfer' && <small> · related</small>}
        </li>
      ))}
      {capacity && <li className="pill sk-gap">{capacity.text}</li>}
    </ul>
  );
}

export default function TalentPanel({ step, ranked, rankings, roles, active, onPick, nudged, onNudge }: Props) {
  const [mode, setMode] = useState<RankMode>('balanced');
  // While the ticket is being filled in, the side bar starts as a quiet overview; the full list is one click away.
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState<RankedPerson | null>(null);

  // On the published page the list stays in the order that was sent to staffing.
  const shownMode: RankMode = step === 3 ? 'balanced' : mode;
  const list = useMemo(
    () =>
      [...ranked]
        .sort(
          (a, b) =>
            groupFor(a.result, shownMode) - groupFor(b.result, shownMode) ||
            pctFor(b.result, shownMode) - pctFor(a.result, shownMode) ||
            Number(b.result.status.kind === 'bench') - Number(a.result.status.kind === 'bench'),
        )
        .filter((r) => pctFor(r.result, shownMode) > 0)
        .slice(0, 5),
    [ranked, shownMode],
  );

  if (step === 1) {
    return (
      <div className="side">
        <h2>Matching talent</h2>
        <p className="sub">Appears as soon as the ticket has must-have skills.</p>
        <div className="empty">Create the ticket to see who could fit, why, and how up to date their data is.</div>
      </div>
    );
  }

  if (step === 2 && !expanded) {
    return (
      <div className="side quiet">
        <h2>Matching talent</h2>
        <p className="sub">Who could fit each role. Fill in the ticket first; this updates as you go.</p>
        <TalentSummary
          rankings={rankings}
          roles={roles}
          onOpen={(i) => {
            onPick(i);
            setExpanded(true);
          }}
        />
        <button className="sum-all" onClick={() => setExpanded(true)}>
          Show all matches
        </button>
        <ProfileQuality people={rankings[0]?.map((r) => r.person) ?? []} nudged={nudged} onNudge={onNudge} />
      </div>
    );
  }

  return (
    <div className="side">
      {step === 2 && (
        <button className="sum-back" onClick={() => setExpanded(false)}>
          ← Overview
        </button>
      )}
      <h2>{step === 3 ? 'Shortlist sent to staffing' : 'Matching talent'}</h2>
      <p className="sub">
        {step === 3
          ? 'Staffing makes the final call.'
          : 'Updates live as you edit the ticket. Tap a person for details.'}{' '}
        Fictional people.
      </p>
      {roles.length > 1 && (
        <div className="role-tabs" role="group" aria-label="Show matches for role">
          {roles.map((label, i) => (
            <button key={i} className={i === active ? 'on' : ''} aria-pressed={i === active} onClick={() => onPick(i)}>
              {i + 1}. {label}
            </button>
          ))}
        </div>
      )}
      {step === 2 && (
        <>
          <div className="modes" role="group" aria-label="Rank by">
            {MODES.map((m) => (
              <button
                key={m.id}
                className={m.id === mode ? 'on' : ''}
                aria-pressed={m.id === mode}
                onClick={() => setMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="mode-hint">{MODES.find((m) => m.id === mode)?.hint}</p>
        </>
      )}
      {list.length ? (
        list.map((entry, i) => {
          const { person: p, result: r } = entry;
          const group = groupFor(r, shownMode);
          const heading =
            i === 0 || groupFor(list[i - 1].result, shownMode) !== group ? GROUP_LABEL[shownMode][group] : '';
          const late = r.availability.match(/(\d+) days late/);
          const f = freshness(p);
          const asked = nudged.includes(p.name);
          const goalsHit = r.goals.filter((g) => g.strength !== 'none').length;
          // The person's own goal this role helps with, strongest first: says why it's a good move for them.
          const topGoal = r.goals.find((g) => g.strength !== 'none');
          return (
            <div key={p.name}>
              {heading && <h3 className={`group g${group}`}>{heading}</h3>}
              <article className={`person ${r.status.kind}`}>
                <p className={`status ${r.status.kind}`}>
                  {r.status.text}
                  {late && <span> · free {late[1]} days after start</span>}
                </p>
                <h3>
                  <button className="open" onClick={() => setOpen(entry)}>
                    {p.name}
                  </button>
                </h3>
                <div className="t">
                  {p.title} · {p.location}
                </div>
                <dl className="rows">
                  <div>
                    <dt>Fit</dt>
                    <dd>
                      <span className={`pill fit-${r.fit}`}>{FIT_LABEL[r.fit]}</span>
                      {r.mustTotal > 0 && (
                        <span className="pill">
                          {r.mustCovered} of {r.mustTotal} must-haves
                        </span>
                      )}
                      {goalsHit > 0 && (
                        <span className="pill fit-growth">
                          {goalsHit} goal{goalsHit > 1 ? 's' : ''} fit
                        </span>
                      )}
                    </dd>
                  </div>
                  {topGoal && (
                    <div>
                      <dt>Goal</dt>
                      <dd className="goal-line">
                        ↑ {topGoal.goal.text}
                        {goalsHit > 1 && <small> · +{goalsHit - 1} more</small>}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt>Skills</dt>
                    <dd>
                      <SkillPills result={r} />
                    </dd>
                  </div>
                  <div>
                    <dt>Profile</dt>
                    <dd>
                      <span className={`pill ${f.level === 'neutral' ? '' : f.level}`}>{f.label}</span>
                      {f.level === 'stale' && (
                        <button className="nudge" disabled={asked} onClick={() => onNudge(p.name)}>
                          {asked ? 'Update requested' : 'Ask to update'}
                        </button>
                      )}
                      {p.alsoProposedFor && <span className="pill busy">Also proposed for {p.alsoProposedFor}</span>}
                    </dd>
                  </div>
                </dl>
                {f.level === 'stale' && (
                  <p className="stale-note" role="note">
                    Score may be off. This profile is {monthsOld(p)} months old, so skills
                    and availability could have changed.
                  </p>
                )}
              </article>
            </div>
          );
        })
      ) : (
        <div className="empty">No matches yet. Add a must-have skill.</div>
      )}
      {open && (
        <ProfileDialog
          entry={open}
          asked={nudged.includes(open.person.name)}
          onNudge={() => onNudge(open.person.name)}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
