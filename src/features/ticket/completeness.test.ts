import { describe, expect, it } from 'vitest';
import { completeness, missingFields } from './completeness';
import { twoRoleTicket } from '../../test/fixtures';

describe('completeness', () => {
  it('is complete only when every role is', () => {
    const t = twoRoleTicket();
    expect(missingFields(t)).toEqual([]);
    expect(completeness(t)).toBe(100);

    t.roles[1] = { ...t.roles[1], sen: '', must: [] };
    expect(missingFields(t)).toEqual(['Role 2 seniority', 'Role 2 must-haves']);
    expect(completeness(t)).toBeLessThan(100);
  });
});
