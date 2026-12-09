import type { Ticket, TicketField } from '../types';
import type { RankedPerson } from './match';

/** Fields that must be filled before publishing, with their labels. */
export const REQUIRED: [TicketField, string][] = [
  ['project', 'Project'],
  ['priority', 'Priority case'],
  ['likelihood', 'Likelihood'],
  ['role', 'Role'],
  ['sen', 'Seniority'],
  ['start', 'Start date'],
  ['alloc', 'Allocation'],
  ['dur', 'Duration'],
  ['loc', 'Location'],
  ['lang', 'Languages'],
];

/** Required fields plus "at least one must-have". */
export const REQUIRED_COUNT = REQUIRED.length + 1;

export const isFilled = (value: string) => value.trim().length > 0;

/** Labels of everything still missing. */
export function missingFields(t: Ticket): string[] {
  const missing = REQUIRED.filter(([key]) => !isFilled(t[key])).map(([, label]) => label);
  if (!t.must.length) missing.push('Must-have skills');
  return missing;
}

export function completeness(t: Ticket): number {
  return Math.round(((REQUIRED_COUNT - missingFields(t).length) / REQUIRED_COUNT) * 100);
}

/** "{Seniority} {Role} · {first 2 must-haves} · {Domain}" */
export function ticketTitle(t: Ticket): string {
  return (
    [t.sen, t.role].filter(Boolean).join(' ') +
    (t.must.length ? ' · ' + t.must.slice(0, 2).join(' & ') : '') +
    (t.domain ? ' · ' + t.domain : '')
  );
}

/** Slack post in the same shape as a detailed staffing ticket. */
export function slackSummary(t: Ticket, shortlist: RankedPerson[]): string {
  const yn = t.priority === 'Yes' ? 'Y' : t.priority === 'No' ? 'N' : '';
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
    `1. ${t.role}${t.sen ? ', ' + t.sen.toLowerCase() : ''}`,
    ...t.must.map((m) => `* ${m}`),
    ...(t.nice.length ? [`* Nice to have: ${t.nice.join(', ')}`] : []),
    '',
    '*Team (already staffed, for context)',
    t.team || 'Nobody yet',
    '',
    `Likelihood: ${t.likelihood}`,
    `Contact: ${t.contact || 'not given'}`,
    `AI shortlist: ${shortlist.map((r) => `${r.person.name} (${r.result.pct}%)`).join(', ')}`,
  ].join('\n');
}
