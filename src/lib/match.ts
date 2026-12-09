import type { Freshness, MatchResult, Person, Reason, RoleNeed } from '../types';
import { DAY_MS, TODAY, formatDayMonth, parseTicketDate } from './dates';

/** Needed skill → skills that transfer to it. */
export const TRANSFERS: Record<string, string[]> = {
  Navigation: ['Maps & location', 'Automotive HMI'],
  'Instrument cluster': ['Automotive HMI', 'Dashboard design'],
  'Automotive HMI': ['Mobility apps', 'Embedded UI'],
  'Design systems': ['Component libraries'],
  'AI/conversational UI': ['Chatbots'],
};

/** How well a person fits one open role of a ticket, with reasons and availability. */
export function score(person: Person, ticket: RoleNeed): MatchResult {
  let points = 0;
  let max = 0;
  const reasons: Reason[] = [];

  for (const skill of ticket.must) {
    max += 3;
    if (person.skills.includes(skill)) {
      points += 3;
      reasons.push({ kind: 'ok', text: skill });
    } else {
      const from = (TRANSFERS[skill] || []).find((t) => person.skills.includes(t));
      if (from) {
        points += 1.5;
        reasons.push({ kind: 'tr', text: `${from} transfers to ${skill}` });
      }
    }
  }

  for (const skill of ticket.nice) {
    max += 1;
    if (person.skills.includes(skill) || person.languages.includes(skill)) {
      points += 1;
      reasons.push({ kind: 'ok', text: `${skill} (nice-to-have)` });
    }
  }

  max += 2;
  let availability: string;
  const start = parseTicketDate(ticket.start);
  if (start) {
    const daysLate = Math.round((person.freeFrom.getTime() - start.getTime()) / DAY_MS);
    if (daysLate <= 0) {
      points += 2;
      availability = 'Available from start';
    } else {
      if (daysLate <= 21) points += 1;
      availability = `Free from ${formatDayMonth(person.freeFrom)}, ${daysLate} days late`;
    }
  } else {
    availability = `Free from ${formatDayMonth(person.freeFrom)}`;
  }

  max += 1;
  const needed = parseInt(ticket.alloc, 10) || 0;
  if (person.capacity >= needed) {
    points += 1;
  } else {
    reasons.push({ kind: 'no', text: `Only ${person.capacity}% capacity` });
  }

  const goal = person.growthGoals.find((g) => ticket.must.includes(g) || ticket.nice.includes(g));
  if (goal) {
    points += 1;
    reasons.push({ kind: 'gr', text: `Wants to grow in ${goal}` });
  }

  if (/and german/i.test(ticket.lang) && !person.languages.includes('German')) {
    points -= 2;
    reasons.push({ kind: 'no', text: 'No German' });
  }

  const pct = max ? Math.max(0, Math.min(98, Math.round((points / max) * 100))) : 0;
  return { pct, reasons, availability };
}

/** Profile freshness from days since the last update. */
export function freshness(person: Person): Freshness {
  const months = Math.max(1, Math.round(person.updatedDaysAgo / 30));
  if (person.updatedDaysAgo < 90) return { level: 'fresh', label: `Profile updated ${months} mo ago` };
  if (person.updatedDaysAgo < 180) return { level: 'neutral', label: `Profile ${months} mo old` };
  return { level: 'stale', label: `Profile ${months} mo old` };
}

export interface RankedPerson {
  person: Person;
  result: MatchResult;
}

/** Everyone, best match first, for one open role. */
export function rank(people: Person[], ticket: RoleNeed): RankedPerson[] {
  return people
    .map((person) => ({ person, result: score(person, ticket) }))
    .sort((a, b) => b.result.pct - a.result.pct);
}

export { TODAY };
