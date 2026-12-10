import type { RankedPerson } from './match';
import type { Priority } from './profile';

interface Props {
  /** One balanced ranking per open role. */
  rankings: RankedPerson[][];
  roles: string[];
  /** Opens the full list for a role. */
  onOpen: (role: number) => void;
}

/** How many names each role shows. */
const SHOWN = 3;

/** Below this, someone outside the first two groups isn't counted as a candidate. */
const MIN_OTHER_PCT = 50;

const GROUPS: { id: Priority; label: string }[] = [
  { id: 0, label: 'On the bench, skills match' },
  { id: 1, label: 'Want to grow in this' },
  { id: 2, label: 'Other matches' },
];

const initials = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2);

/**
 * A quiet overview while the ticket is being filled in: per open role, a bar of how many
 * people could fit and the top few names. The full list opens on demand, so the form stays
 * the thing to look at.
 */
export default function TalentSummary({ rankings, roles, onOpen }: Props) {
  // The bar is measured against everyone, so roles can be compared at a glance.
  const total = Math.max(1, ...rankings.map((r) => r.length));
  return (
    <div className="summary">
      <ul className="sum-legend" aria-label="Bar colours">
        {GROUPS.map((g) => (
          <li key={g.id} className={`g${g.id}`}>
            {g.label}
          </li>
        ))}
      </ul>
      <ol className="sum-roles">
        {rankings.map((ranked, i) => {
          const matches = ranked.filter((r) => r.result.priority < 2 || r.result.pct >= MIN_OTHER_PCT);
          const count = (p: Priority) => matches.filter((r) => r.result.priority === p).length;
          const top = matches.slice(0, SHOWN);
          const label = roles[i] || 'Open role';
          const best = matches.length ? Math.max(...matches.map((r) => r.result.pct)) : undefined;
          return (
            <li key={i}>
              <button className="sum-role" onClick={() => onOpen(i)} aria-label={`Show all matches for ${label}`}>
                <span className="sum-head">
                  <span className="sum-name">
                    {roles.length > 1 && `${i + 1}. `}
                    {label}
                  </span>
                  <span className="sum-count">
                    {matches.length ? `${matches.length} of ${ranked.length} could fit` : 'No strong matches yet'}
                  </span>
                </span>
                <span
                  className="sum-bar"
                  role="img"
                  aria-label={GROUPS.map((g) => `${count(g.id)} ${g.label.toLowerCase()}`).join(', ')}
                >
                  {GROUPS.map((g) =>
                    count(g.id) ? (
                      <span key={g.id} className={`g${g.id}`} style={{ width: `${(count(g.id) / total) * 100}%` }} />
                    ) : null,
                  )}
                </span>
                {top.length > 0 && (
                  <span className="sum-top">
                    <span className="sum-faces" aria-hidden="true">
                      {top.map(({ person, result }) => (
                        <span key={person.name} className={`face g${result.priority}`}>
                          {initials(person.name)}
                        </span>
                      ))}
                    </span>
                    <span className="sum-names">
                      {top.map(({ person }) => person.name.split(' ')[0]).join(', ')}
                      {best !== undefined && <small> · best {best}%</small>}
                    </span>
                    <span className="sum-go" aria-hidden="true">
                      →
                    </span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
