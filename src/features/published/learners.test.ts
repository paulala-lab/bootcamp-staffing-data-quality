import { describe, expect, it } from 'vitest';
import { findLearners } from './learners';
import { rank } from '../talent/match';
import { PEOPLE } from '../talent/people';
import { roleNeed } from '../../shared/ticket';
import { twoRoleTicket } from '../../test/fixtures';

describe('findLearners', () => {
  const t = twoRoleTicket();
  const shortlists = t.roles.map((_, i) => rank(PEOPLE, roleNeed(t, i)).slice(0, 3));

  it('never suggests someone who is already on a shortlist', () => {
    const onList = new Set(shortlists.flat().map((x) => x.person.name));
    for (const l of findLearners(t, PEOPLE, shortlists)) expect(onList.has(l.person.name)).toBe(false);
  });

  it('only suggests people whose growth goal is asked for by the ticket', () => {
    const wanted = t.roles.flatMap((r) => [...r.must, ...r.nice]);
    for (const l of findLearners(t, PEOPLE, shortlists)) {
      expect(wanted).toContain(l.wants);
      expect(l.person.growthGoals).toContain(l.wants);
    }
  });

  it('returns at most the requested number', () => {
    expect(findLearners(t, PEOPLE, [], 1).length).toBeLessThanOrEqual(1);
  });
});
