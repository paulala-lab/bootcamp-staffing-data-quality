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

/** Something still missing, and the id of the field that fills it. */
export interface MissingItem {
  label: string;
  target: string;
}

/** Everything still missing. Role labels get a number once there are several roles. */
export function missingItems(t: Ticket): MissingItem[] {
  const missing = REQUIRED.filter(([key]) => !isFilled(t[key])).map(([key, label]) => ({ label, target: `f-${key}` }));
  t.roles.forEach((r, i) => {
    const prefix = t.roles.length > 1 ? `Role ${i + 1} ` : '';
    if (!isFilled(r.role)) missing.push({ label: prefix ? `${prefix}title` : 'Role', target: `f-role-${r.id}` });
    if (!r.sen) missing.push({ label: prefix ? `${prefix}seniority` : 'Seniority', target: `f-sen-${r.id}` });
    if (!r.must.length) missing.push({ label: prefix ? `${prefix}must-haves` : 'Must-have skills', target: `f-must-${r.id}` });
  });
  return missing;
}

/** Labels of everything still missing. */
export const missingFields = (t: Ticket): string[] => missingItems(t).map((m) => m.label);

export function completeness(t: Ticket): number {
  const total = REQUIRED.length + PER_ROLE * t.roles.length;
  return Math.round(((total - missingFields(t).length) / total) * 100);
}
