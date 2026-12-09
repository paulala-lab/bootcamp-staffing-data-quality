import type { Ticket } from '../../shared/types';
import type { RankedPerson } from '../talent/match';
import { ticketTitle } from '../../shared/ticket';

export const LEARNING_LINE = 'Learning opportunity: open to colleagues who want to learn this on the job. Raise your hand!';
export const SMILE_OPENER = ':tada: Fresh opportunity, handle with care and enthusiasm.';
export const SMILE_CLOSER = 'P.S. Whoever says yes first gets bragging rights.';

export interface SummaryOptions {
  /** Adds a line that invites colleagues who want to learn the skills on the job. */
  learning?: boolean;
  /** Wraps the post in a friendly opener and a P.S. */
  smile?: boolean;
}

/** Slack post in the same shape as a detailed staffing ticket. `shortlists` has one list per role. */
export function slackSummary(t: Ticket, shortlists: RankedPerson[][], options: SummaryOptions = {}): string {
  const text = baseSummary(t, shortlists);
  const lines = options.learning ? [text, '', LEARNING_LINE] : [text];
  return options.smile ? [SMILE_OPENER, '', ...lines, '', SMILE_CLOSER].join('\n') : lines.join('\n');
}

function baseSummary(t: Ticket, shortlists: RankedPerson[][]): string {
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
