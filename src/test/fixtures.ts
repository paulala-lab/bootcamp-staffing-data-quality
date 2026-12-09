import { parseRequest } from '../features/ticket/parseRequest';
import { SAMPLE_REQUEST } from '../features/request/sample';
import { newRole } from '../shared/ticket';
import type { Ticket } from '../shared/types';

/** Test helper shared by all areas: the sample ticket, all questions answered, plus a second fictional role. */
export function twoRoleTicket(): Ticket {
  const { ticket, questions } = parseRequest(SAMPLE_REQUEST);
  for (const q of questions) {
    if (q.field !== 'role') ticket[q.field] = q.options[0];
  }
  ticket.roles.push({ ...newRole(), role: 'AI Engineer', sen: 'Mid', must: ['Prototyping'] });
  return ticket;
}
