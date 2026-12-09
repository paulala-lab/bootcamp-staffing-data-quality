import type { OpenRole, RoleNeed, Ticket, TicketField } from '../types';
import type { RankedPerson } from './match';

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

export const isFilled = (value: string) => value.trim().length > 0;

let nextId = 2;
export const newRole = (): OpenRole => ({ id: `r${nextId++}`, role: '', sen: '', must: [], nice: [] });

/** The case details plus one role: what talent is matched against. */
export function roleNeed(t: Ticket, i: number): RoleNeed {
  const { roles, ...rest } = t;
  return { ...rest, ...roles[i] };
}

/** "Senior UX Designer" */
export const roleLabel = (r: OpenRole) => [r.sen, r.role].filter(Boolean).join(' ') || 'Untitled role';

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

/**
 * One role: "{Seniority} {Role} · {first 2 must-haves} · {Domain}".
 * Several roles: "{Role 1} + {Role 2} · {Domain}".
 */
export function ticketTitle(t: Ticket): string {
  const domain = t.domain ? ' · ' + t.domain : '';
  if (t.roles.length > 1) return t.roles.map(roleLabel).join(' + ') + domain;
  const r = t.roles[0];
  if (!r) return t.domain;
  return [r.sen, r.role].filter(Boolean).join(' ') + (r.must.length ? ' · ' + r.must.slice(0, 2).join(' & ') : '') + domain;
}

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
