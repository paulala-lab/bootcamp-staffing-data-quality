import { freshness, type RankedPerson } from './match';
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

export default function TalentPanel({ step, ranked, roles, active, onPick, nudged, onNudge }: Props) {
  if (step === 1) {
    return (
      <div className="side">
        <h2>Matching talent</h2>
        <p className="sub">Appears as soon as the ticket has must-have skills.</p>
        <div className="empty">Create the ticket to see who could fit, why, and how up to date their data is.</div>
      </div>
    );
  }

  const list = ranked.filter((r) => r.result.pct > 0).slice(0, 5);
  return (
    <div className="side">
      <h2>{step === 3 ? 'Shortlist sent to staffing' : 'Matching talent'}</h2>
      <p className="sub">
        {step === 3 ? 'Staffing makes the final call.' : 'Updates live as you edit the ticket. Staffing makes the final call.'} Fictional people.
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
      {list.length ? (
        list.map(({ person: p, result: r }) => {
          const f = freshness(p);
          const asked = nudged.includes(p.name);
          return (
            <article className="person" key={p.name}>
              <div className="ph">
                <div>
                  <h3>{p.name}</h3>
                  <div className="t">
                    {p.title} · {p.location}
                  </div>
                </div>
                <div className="pct" aria-label={`${r.pct}% match`}>
                  {r.pct}%
                </div>
              </div>
              <div className="mbar" aria-hidden="true">
                <i style={{ width: `${r.pct}%` }} />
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
    </div>
  );
}
