import { describe, expect, it } from 'vitest';
import { PEOPLE } from './people';
import { qualityCounts, staleProfiles } from './quality';

const aged = (days: number) => ({ ...PEOPLE[0], updatedDaysAgo: days });

describe('qualityCounts', () => {
  it('splits profiles at 90 and 180 days', () => {
    const people = [aged(89), aged(90), aged(179), aged(180), aged(420)];
    expect(qualityCounts(people)).toEqual({ fresh: 1, aging: 2, outdated: 2 });
  });

  it('adds up to everyone in the sample data', () => {
    const c = qualityCounts(PEOPLE);
    expect(c.fresh + c.aging + c.outdated).toBe(PEOPLE.length);
    expect(c.outdated).toBeGreaterThan(0);
  });
});

describe('staleProfiles', () => {
  it('lists only non-fresh profiles, oldest first', () => {
    const rows = staleProfiles(PEOPLE);
    const days = rows.map((r) => r.person.updatedDaysAgo);
    expect(days).toEqual([...days].sort((a, b) => b - a));
    expect(days.every((d) => d >= 90)).toBe(true);
  });

  it('marks 180 days and older as outdated and the rest as aging', () => {
    const rows = staleProfiles([aged(100), aged(200)]);
    expect(rows.map((r) => r.level)).toEqual(['outdated', 'aging']);
  });
});
