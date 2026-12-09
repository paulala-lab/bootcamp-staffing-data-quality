import type { Ticket } from '../../shared/types';
import type { RankedPerson } from '../talent/match';
import { ticketTitle } from '../../shared/ticket';

/** Slack post in the same shape as a detailed staffing ticket. `shortlists` has one list per role. */
export function slackSummary(t: Ticket, shortlists: RankedPerson[][]): string {
  const yn = t.priority === 'Yes' ? 'Y' : t.priority === 'No' ? 'N' : '';
  const roles = t.roles.flatMap((r, i) => [
    `${i + 1}. ${r.role}${r.sen ? ', ' + r.sen.toLowerCase() : ''}`,
    ...r.must.map((m) => `* ${m}`),
    ...(r.nice.length ? [`* Nice to have: ${r.nice.join(', ')}`] : []),
    `AI shortlist: ${(shortlists[i] || []).map((x) => `${x.person.name} (${x.result.pct}%)`).join(', ') || 'no matches'}`,
    '',
  ]);
  return [
    `Staffing ticket: ${ticketTitle(t)}${t.priority === 'Yes' ? ' :star:' : ''}`,
    '',
    `*Client: ${t.client}`,
    `*Project: ${t.project}`,
    `*Domain: ${t.domain}`,
    `*Priority case: ${yn}`,
    `*Start date: ${t.start}`,
    `*Duration: ${t.dur}`,
    `*Allocation: ${t.alloc}`,
    `*Language: ${t.lang}`,
    `*Location: ${t.loc}`,
    '',
    '*Skills/Roles (open)',
    '',
    ...roles,
    '*Team (already staffed, for context)',
    t.team || 'Nobody yet',
    '',
    `Likelihood: ${t.likelihood}`,
    `Contact: ${t.contact || 'not given'}`,
  ].join('\n');
}
