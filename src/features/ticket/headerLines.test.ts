import { describe, expect, it } from 'vitest';
import { headerLines } from './headerLines';
import { twoRoleTicket } from '../../test/fixtures';

describe('headerLines', () => {
  it('drafts the title from the role and the subtitle from the domain', () => {
    const t = twoRoleTicket();
    t.roles = [t.roles[0]];
    expect(headerLines(t)).toEqual({ title: 'Senior UX Designer', subtitle: 'Automotive' });
  });

  it('joins several roles in the title', () => {
    expect(headerLines(twoRoleTicket()).title).toBe('Senior UX Designer + Mid AI Engineer');
  });

  it('falls back when there are no roles or no domain', () => {
    const t = { ...twoRoleTicket(), roles: [], domain: '' };
    expect(headerLines(t)).toEqual({ title: 'New ticket', subtitle: '' });
  });
});
