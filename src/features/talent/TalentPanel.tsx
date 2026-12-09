import { useMemo, useState } from 'react';
import { freshness, pctFor, type RankMode, type RankedPerson } from './match';
import type { TalentMatch } from './profile';
import ProfileDialog from './ProfileDialog';
import './talent.css';

interface Props {
  step: 1 | 2 | 3;
  ranked: RankedPerson[];
  /** Role labels; tabs appear when there are several. */
  roles: string[];
  active: number;
  onPick: (i: number) => void;
  nudged: string[];
  onNudge: (name: string) => void;
}

const MODES: { id: RankMode; label: string; hint: string }[] = [
  { id: 'balanced', label: 'Balanced', hint: 'Skills first, with a lift for people who would grow in this role.' },
  { id: 'fit', label: 'Fit now', hint: 'Who can do it today. Growth is left out.' },
  { id: 'growth', label: 'Growth', hint: 'Who would learn most, for when there is room to develop someone.' },
];

export const FIT_LABEL: Record<TalentMatch['fit'], string> = {
  ready: 'Ready now',
  growth: 'Growth fit',
  partial: 'Partial fit',
};

export default function TalentPanel({ step, ranked, roles, active, onPick, nudged, onNudge }: Props) {
  const [mode, setMode] = useState<RankMode>('balanced');
  const [open, setOpen] = useState<RankedPerson | null>(null);

  // On the published page the list stays in the order that was sent to staffing.
  const shownMode: RankMode = step === 3 ? 'balanced' : mode;
  const list = useMemo(
    () =>
      [...ranked]
        .sort((a, b) => pctFor(b.result, shownMode) - pctFor(a.result, shownMode))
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

  return (
    <div className="side">
      <h2>{step === 3 ? 'Shortlist sent to staffing' : 'Matching talent'}</h2>
      <p className="sub">
        {step === 3 ? 'Staffing makes the final call.' : 'Updates live as you edit the ticket. Tap a person for details.'} Fictional people.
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
              <button key={m.id} className={m.id === mode ? 'on' : ''} aria-pressed={m.id === mode} onClick={() => setMode(m.id)}>
                {m.label}
              </button>
            ))}
          </div>
          <p className="mode-hint">{MODES.find((m) => m.id === mode)?.hint}</p>
        </>
      )}
      {list.length ? (
        list.map((entry) => {
          const { person: p, result: r } = entry;
          const pct = pctFor(r, shownMode);
          const f = freshness(p);
          const asked = nudged.includes(p.name);
          const goalsHit = r.goals.filter((g) => g.strength !== 'none').length;
          return (
            <article className="person" key={p.name}>
              <div className="ph">
                <div>
                  <h3>
                    <button className="open" onClick={() => setOpen(entry)}>
                      {p.name}
                    </button>
                  </h3>
                  <div className="t">
                    {p.title} · {p.location}
                  </div>
                </div>
                <div className="pct" aria-label={`${pct}% match`}>
                  {pct}%
                </div>
              </div>
              <div className="mbar" aria-hidden="true">
                <i style={{ width: `${pct}%` }} />
              </div>
              <div className="meta first">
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
              </div>
              <ul className="why">
                {r.reasons.slice(0, 4).map((reason) => (
                  <li key={reason.text} className={reason.kind}>
                    {reason.text}
                  </li>
                ))}
              </ul>
              <div className="meta">
                <span className="pill">{r.availability}</span>
                <span className={`pill ${f.level === 'neutral' ? '' : f.level}`}>{f.label}</span>
                {f.level === 'stale' && (
                  <button className="nudge" disabled={asked} onClick={() => onNudge(p.name)}>
                    {asked ? 'Update requested' : 'Ask to update'}
                  </button>
                )}
                {p.alsoProposedFor && <span className="pill busy">Also proposed for {p.alsoProposedFor}</span>}
              </div>
            </article>
          );
        })
      ) : (
        <div className="empty">No matches yet. Add a must-have skill.</div>
      )}
      {open && (
        <ProfileDialog
          entry={open}
          mode={shownMode}
          asked={nudged.includes(open.person.name)}
          onNudge={() => onNudge(open.person.name)}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
