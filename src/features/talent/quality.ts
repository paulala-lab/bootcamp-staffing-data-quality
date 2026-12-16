import type { Person } from '../../shared/types';
import { freshness, monthsOld } from './match';

export interface QualityCounts {
  fresh: number;
  aging: number;
  outdated: number;
}

export interface QualityRow {
  person: Person;
  months: number;
  /** Outdated profiles can be asked to update; aging ones are only flagged. */
  level: 'aging' | 'outdated';
}

/** How many profiles are fresh, aging and outdated. */
export function qualityCounts(people: Person[]): QualityCounts {
  const counts: QualityCounts = { fresh: 0, aging: 0, outdated: 0 };
  for (const p of people) {
    const level = freshness(p).level;
    if (level === 'fresh') counts.fresh += 1;
    else if (level === 'neutral') counts.aging += 1;
    else counts.outdated += 1;
  }
  return counts;
}

/** Profiles that are not fresh, oldest first. */
export function staleProfiles(people: Person[]): QualityRow[] {
  return people
    .filter((p) => freshness(p).level !== 'fresh')
    .sort((a, b) => b.updatedDaysAgo - a.updatedDaysAgo)
    .map((person) => ({
      person,
      months: monthsOld(person),
      level: freshness(person).level === 'stale' ? 'outdated' : 'aging',
    }));
}
