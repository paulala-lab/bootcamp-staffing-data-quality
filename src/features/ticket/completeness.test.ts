import { describe, expect, it } from 'vitest';
import { completeness, missingFields, missingItems } from './completeness';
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

describe('missingItems', () => {
  it('points each missing part at the field that fills it', () => {
    const t = twoRoleTicket();
    t.start = '';
    t.roles[1] = { ...t.roles[1], must: [] };
    expect(missingItems(t)).toEqual([
      { label: 'Start date', target: 'f-start' },
      { label: 'Role 2 must-haves', target: `f-must-${t.roles[1].id}` },
    ]);
  });
});
