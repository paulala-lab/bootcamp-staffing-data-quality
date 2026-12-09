import { describe, expect, it } from 'vitest';
import { completeness, missingFields, newRole, roleNeed, slackSummary, ticketTitle } from './ticket';
import { parseRequest } from './parseRequest';
import { rank } from './match';
import { PEOPLE } from '../data/people';
import { SAMPLE_REQUEST } from '../data/sample';
import type { Ticket } from '../types';

/** The sample ticket, all questions answered, plus a second fictional role. */
function twoRoleTicket(): Ticket {
  const { ticket, questions } = parseRequest(SAMPLE_REQUEST);
  for (const q of questions) {
    if (q.field !== 'role') ticket[q.field] = q.options[0];
  }
  ticket.roles.push({ ...newRole(), role: 'AI Engineer', sen: 'Mid', must: ['Prototyping'] });
  return ticket;
}

describe('tickets with several roles', () => {
  it('is complete only when every role is', () => {
    const t = twoRoleTicket();
    expect(missingFields(t)).toEqual([]);
    expect(completeness(t)).toBe(100);

    t.roles[1] = { ...t.roles[1], sen: '', must: [] };
    expect(missingFields(t)).toEqual(['Role 2 seniority', 'Role 2 must-haves']);
    expect(completeness(t)).toBeLessThan(100);
  });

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

  it('lists every role with its own shortlist in the Slack summary', () => {
    const t = twoRoleTicket();
    const shortlists = t.roles.map((_, i) => rank(PEOPLE, roleNeed(t, i)).slice(0, 2));
    const text = slackSummary(t, shortlists);
    expect(text).toContain('1. UX Designer, senior');
    expect(text).toContain('2. AI Engineer, mid\n* Prototyping');
    expect(text.match(/AI shortlist:/g)).toHaveLength(2);
  });
});
