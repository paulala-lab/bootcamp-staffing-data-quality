import type { Ticket, TicketField } from '../types';
import type { RankedPerson } from './match';

/** Fields that must be filled before publishing, with their labels. */
export const REQUIRED: [TicketField, string][] = [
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

export function slackSummary(t: Ticket, shortlist: RankedPerson[]): string {
  return [
    `:briefcase: New opportunity: ${ticketTitle(t)}`,
    `Client: ${t.client}`,
    `Start ${t.start} · ${t.alloc} · ${t.dur} · ${t.loc}`,
    `Must-have: ${t.must.join(', ')}`,
    `Nice-to-have: ${t.nice.join(', ') || 'none'}`,
    `Languages: ${t.lang}`,
    `AI shortlist: ${shortlist.map((r) => `${r.person.name} (${r.result.pct}%)`).join(', ')}`,
  ].join('\n');
}
