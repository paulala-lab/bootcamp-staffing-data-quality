import { describe, expect, it } from 'vitest';
import { roleNeed, ticketTitle } from './ticket';
import { twoRoleTicket } from '../test/fixtures';

describe('shared ticket helpers', () => {
  it('titles the ticket with every role', () => {
    expect(ticketTitle(twoRoleTicket())).toBe('Senior UX Designer + Mid AI Engineer · Automotive');
  });

  it('matches each role against its own skills and the shared case details', () => {
    const t = twoRoleTicket();
    const need = roleNeed(t, 1);
    expect(need.role).toBe('AI Engineer');
    expect(need.must).toEqual(['Prototyping']);
    expect(need.start).toBe(t.start);
  });
});
