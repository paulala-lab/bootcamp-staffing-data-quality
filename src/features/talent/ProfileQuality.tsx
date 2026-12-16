import type { Person } from '../../shared/types';
import { OUTDATED_FROM_DAYS } from './match';
import { qualityCounts, staleProfiles } from './quality';

interface Props {
  people: Person[];
  nudged: string[];
  onNudge: (name: string) => void;
}

const SEGMENTS = [
  { key: 'fresh', label: 'Fresh, under 3 months' },
  { key: 'aging', label: 'Aging, 3 to 6 months' },
  { key: 'outdated', label: 'Outdated, 6 months or more' },
] as const;

/**
 * How up to date the talent data is: a bar of fresh, aging and outdated profiles, and the
 * oldest ones with a way to ask for an update. Data quality decides how far a match can be trusted.
 */
export default function ProfileQuality({ people, nudged, onNudge }: Props) {
  if (!people.length) return null;
  const counts = qualityCounts(people);
  const rows = staleProfiles(people).slice(0, 6);
  const oldest = Math.max(1, ...people.map((p) => p.updatedDaysAgo));
  const summary = SEGMENTS.map((s) => `${counts[s.key]} ${s.key}`).join(', ');
  return (
    <section className="quality" aria-labelledby="quality-title">
      <p className="overline">Talent data quality</p>
      <h3 id="quality-title">
        {counts.outdated} of {people.length} profiles are outdated
      </h3>
      <div className="q-bar" role="img" aria-label={summary}>
        {SEGMENTS.map((s) =>
          counts[s.key] ? (
            <span key={s.key} className={`q-${s.key}`} style={{ flexGrow: counts[s.key] }}>
              {counts[s.key]}
            </span>
          ) : null,
        )}
      </div>
      <ul className="q-legend">
        {SEGMENTS.map((s) => (
          <li key={s.key} className={`q-${s.key}`}>
            {s.label}
          </li>
        ))}
      </ul>
      <ol className="q-rows" aria-label="Oldest profiles first">
        {rows.map(({ person, months, level }) => {
          const asked = nudged.includes(person.name);
          return (
            <li key={person.name}>
              <div className="q-who">
                <b>{person.name}</b>
                <span>
                  {person.title}, {person.location}
                </span>
              </div>
              <span className="q-track" aria-hidden="true">
                <i className={`q-${level}`} style={{ width: `${(person.updatedDaysAgo / oldest) * 100}%` }} />
                <u style={{ left: `${(OUTDATED_FROM_DAYS / oldest) * 100}%` }} />
              </span>
              <span className="q-age">{months} mo</span>
              {level === 'outdated' ? (
                <button className="nudge" disabled={asked} onClick={() => onNudge(person.name)}>
                  {asked ? 'Update requested' : 'Ask to update'}
                </button>
              ) : (
                <small>Getting close</small>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
