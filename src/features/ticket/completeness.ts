import type { Ticket, TicketField } from '../../shared/types';
import { isFilled } from '../../shared/ticket';

/** Case-level fields that must be filled before publishing, with their labels. */
export const REQUIRED: [TicketField, string][] = [
  ['project', 'Project'],
  ['priority', 'Priority case'],
  ['likelihood', 'Likelihood'],
  ['start', 'Start date'],
  ['alloc', 'Allocation'],
  ['dur', 'Duration'],
  ['loc', 'Location'],
  ['lang', 'Languages'],
];

/** Each role needs a title, a seniority and at least one must-have. */
const PER_ROLE = 3;

/** Labels of everything still missing. Role labels get a number once there are several roles. */
export function missingFields(t: Ticket): string[] {
  const missing = REQUIRED.filter(([key]) => !isFilled(t[key])).map(([, label]) => label);
  t.roles.forEach((r, i) => {
    const prefix = t.roles.length > 1 ? `Role ${i + 1} ` : '';
    if (!isFilled(r.role)) missing.push(prefix ? `${prefix}title` : 'Role');
    if (!r.sen) missing.push(prefix ? `${prefix}seniority` : 'Seniority');
    if (!r.must.length) missing.push(prefix ? `${prefix}must-haves` : 'Must-have skills');
  });
  return missing;
}

export function completeness(t: Ticket): number {
  const total = REQUIRED.length + PER_ROLE * t.roles.length;
  return Math.round(((total - missingFields(t).length) / total) * 100);
}
