/**
 * Shared ticket helpers used by more than one area. Change with care: tell the team.
 */
import type { OpenRole, RoleNeed, Ticket } from './types';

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
