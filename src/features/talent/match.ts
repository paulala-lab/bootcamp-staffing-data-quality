import type { Freshness, Person, Reason, RoleNeed } from '../../shared/types';
import { DAY_MS, TODAY, formatDayMonth, parseTicketDate } from '../../shared/dates';
import type { Goal, GoalMatch, Level, Priority, SkillRow, Status, TalentMatch, TalentProfile } from './profile';

/** Needed skill → skills that transfer to it. */
export const TRANSFERS: Record<string, string[]> = {
  Navigation: ['Maps & location', 'Automotive HMI'],
  'Instrument cluster': ['Automotive HMI', 'Dashboard design'],
  'Automotive HMI': ['Mobility apps', 'Embedded UI'],
  'Design systems': ['Component libraries'],
  'AI/conversational UI': ['Chatbots'],
  'LLMs & agents': ['AI/conversational UI', 'Chatbots'],
  'Service design': ['User research'],
};

export type RoleFamily = 'design' | 'engineering' | 'data';

/** Order matters: "Data Engineer" is data, "AI Engineer" is engineering. */
const FAMILIES: [RegExp, RoleFamily][] = [
  [/\bdata\b|analyst|scientist/i, 'data'],
  [/engineer|developer|architect|\bdev\b/i, 'engineering'],
  [/design|\bux\b|\bui\b|research/i, 'design'],
];

/** Families close enough that someone can step in, with a lower score. */
const ADJACENT: [RoleFamily, RoleFamily][] = [['data', 'engineering']];

/** What kind of work a role title or job title is, or null if it can't tell. */
export function roleFamily(title: string): RoleFamily | null {
  return FAMILIES.find(([re]) => re.test(title))?.[1] ?? null;
}

const adjacent = (a: RoleFamily, b: RoleFamily) =>
  ADJACENT.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** Highest score for someone who does a different kind of work than the role asks for. */
const OFF_ROLE_CAP = 30;

/**
 * How much growth counts in each ranking. A growth opportunity on a must-have is worth 2 points
 * and a full skill match 3, so in the balanced ranking (×0.5) growth is worth a third of a skill:
 * it lifts keen people above equally skilled ones, but experts still come first.
 */
export const GROWTH_WEIGHT = { fit: 0, balanced: 0.5, growth: 1.5 } as const;
export type RankMode = keyof typeof GROWTH_WEIGHT;

/** 0 = doesn't have the skill. */
export function levelOf(p: TalentProfile, skill: string): 0 | Level {
  return p.skills.includes(skill) ? (p.level[skill] ?? 2) : 0;
}

/** Explicit interest first; then growth goals and personal goals count as high interest. */
export function interestOf(p: TalentProfile, skill: string): Level {
  if (p.interest[skill]) return p.interest[skill];
  if (p.growthGoals.includes(skill) || p.goals.some((g) => g.about.includes(skill))) return 3;
  return p.skills.includes(skill) ? 2 : 1;
}

/** A skill the role needs that the person is new to but keen on. */
const isGrowth = (p: TalentProfile, skill: string) => levelOf(p, skill) <= 1 && interestOf(p, skill) === 3;

/** Does this goal relate to the role, and why. Strong: a must-have or the role itself. Fits: a nice-to-have or the domain. */
export function matchGoal(goal: Goal, need: RoleNeed): GoalMatch {
  const must = goal.about.find((a) => need.must.includes(a));
  if (must) return { goal, strength: 'strong', why: `The role needs ${must}.` };
  if (need.role && goal.about.includes(need.role)) return { goal, strength: 'strong', why: `It's a ${need.role} role.` };
  const nice = goal.about.find((a) => need.nice.includes(a));
  if (nice) return { goal, strength: 'fits', why: `${nice} is a nice-to-have here.` };
  if (need.domain && goal.about.includes(need.domain)) return { goal, strength: 'fits', why: `The project is in ${need.domain}.` };
  if (need.sen === 'Lead' && goal.about.includes('Lead')) return { goal, strength: 'fits', why: "It's a lead role." };
  return { goal, strength: 'none', why: '' };
}

const STRENGTH_ORDER = { strong: 0, fits: 1, none: 2 };

/** How well a person fits one open role of a ticket, with reasons, growth and goals. */
export function score(person: TalentProfile, ticket: RoleNeed): TalentMatch {
  let points = 0;
  let max = 0;
  /** Growth points: kept apart so each ranking can weigh them differently. */
  let growth = 0;
  const reasons: Reason[] = [];
  const skills: SkillRow[] = [];
  let mustCovered = 0;
  let mustGrowth = false;

  // Role type: a designer is not a match for an engineering role, however many skills overlap.
  let offRole = false;
  const wanted = roleFamily(ticket.role);
  const has = roleFamily(person.title);
  if (wanted) {
    max += 2;
    if (has === wanted) {
      points += 2;
    } else if (has && adjacent(has, wanted)) {
      points += 1;
      reasons.push({ kind: 'tr', text: `${person.title} can step into ${ticket.role}` });
    } else {
      offRole = true;
      reasons.push({ kind: 'no', text: `Different role: ${person.title}` });
    }
  }

  const rate = (skill: string, mustHave: boolean) => {
    let level = levelOf(person, skill);
    const interest = interestOf(person, skill);
    const weight = mustHave ? 3 : 1;
    max += weight;
    let verdict: SkillRow['verdict'] = 'gap';
    if (level === 3) {
      points += weight;
      verdict = 'strong';
      reasons.push({ kind: 'ok', text: mustHave ? `${skill} (expert)` : `${skill} (nice-to-have)` });
    } else if (level === 2) {
      points += weight * (mustHave ? 0.85 : 1);
      verdict = 'solid';
      reasons.push({ kind: 'ok', text: mustHave ? skill : `${skill} (nice-to-have)` });
    } else {
      // Only a solid or expert skill transfers.
      const from = level ? undefined : (TRANSFERS[skill] || []).find((t) => levelOf(person, t) >= 2);
      if (level === 1) points += weight * 0.5;
      if (from) {
        points += weight * 0.5;
        verdict = 'transfer';
        reasons.push({ kind: 'tr', text: `${from} transfers to ${skill}` });
      }
      if (isGrowth(person, skill)) {
        growth += mustHave ? 2 : 0.5;
        if (mustHave) mustGrowth = true;
        if (verdict === 'gap') verdict = 'grow';
        reasons.push({ kind: 'gr', text: `Wants to grow in ${skill}` });
      }
    }
    if (mustHave && (verdict === 'strong' || verdict === 'solid')) mustCovered++;
    // Languages in the nice-to-haves (e.g. German) are checked against languages, not skills.
    if (!mustHave && verdict === 'gap' && person.languages.includes(skill)) {
      points += 1;
      level = 2;
      verdict = 'solid';
      reasons.push({ kind: 'ok', text: `${skill} (nice-to-have)` });
    }
    skills.push({ skill, level, interest, verdict, mustHave });
  };
  ticket.must.forEach((s) => rate(s, true));
  ticket.nice.forEach((s) => rate(s, false));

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

  if (/and german/i.test(ticket.lang) && !person.languages.includes('German')) {
    points -= 2;
    reasons.push({ kind: 'no', text: 'No German' });
  }

  // Personal goals this role helps with count as growth too.
  const goals = person.goals
    .map((g) => matchGoal(g, ticket))
    .sort((a, b) => STRENGTH_ORDER[a.strength] - STRENGTH_ORDER[b.strength]);
  growth += Math.min(1, goals.reduce((sum, g) => sum + (g.strength === 'strong' ? 0.5 : g.strength === 'fits' ? 0.25 : 0), 0));

  const cap = offRole ? OFF_ROLE_CAP : 98;
  const pctFor = (mode: RankMode) =>
    max ? Math.max(0, Math.min(cap, Math.round(((points + GROWTH_WEIGHT[mode] * growth) / max) * 100))) : 0;

  const mustTotal = ticket.must.length;
  const fit = mustTotal && mustCovered === mustTotal ? 'ready' : mustGrowth ? 'growth' : 'partial';

  const status = statusOf(person);
  // Matching skills means at least half the must-haves, and the right kind of work.
  const skilled = !offRole && mustTotal > 0 && mustCovered * 2 >= mustTotal;
  const priority: Priority = status.kind === 'bench' && skilled ? 0 : mustGrowth && !offRole ? 1 : 2;

  const relevant = new Set([...ticket.must, ...ticket.nice]);
  const relevantProjects = person.projects
    .filter((p) => p.skills.some((s) => relevant.has(s)) || (ticket.domain && p.domain === ticket.domain))
    .sort((a, b) => b.year - a.year);

  return {
    pct: pctFor('balanced'),
    fitPct: pctFor('fit'),
    growthPct: pctFor('growth'),
    reasons,
    availability,
    fit,
    mustCovered,
    mustTotal,
    skills,
    goals,
    relevantProjects,
    status,
    priority,
  };
}

/** Whole weeks between two dates, at least 1. */
const weeksBetween = (from: Date, to: Date) => Math.max(1, Math.round((to.getTime() - from.getTime()) / (7 * DAY_MS)));

/** On the bench (and for how long), or on which project until when. */
export function statusOf(person: TalentProfile): Status {
  if (person.current) {
    return { kind: 'project', text: `On ${person.current.project} until ${formatDayMonth(person.current.until)}` };
  }
  const since = person.benchSince ?? TODAY;
  return { kind: 'bench', text: `On the bench · ${weeksBetween(since, TODAY)} wks` };
}

/** The score a ranking mode sorts by. */
export const pctFor = (r: TalentMatch, mode: RankMode) =>
  mode === 'fit' ? r.fitPct : mode === 'growth' ? r.growthPct : r.pct;

/** A profile this many days old or more stops counting as fresh. */
export const AGING_FROM_DAYS = 90;
/** A profile this many days old or more is outdated. */
export const OUTDATED_FROM_DAYS = 180;

const DAYS_PER_MONTH = 30;

/** How old a profile is in whole months, never below 1. */
export const monthsOld = (person: Person) => Math.max(1, Math.round(person.updatedDaysAgo / DAYS_PER_MONTH));

/** Profile freshness from days since the last update. */
export function freshness(person: Person): Freshness {
  const months = monthsOld(person);
  if (person.updatedDaysAgo < AGING_FROM_DAYS) return { level: 'fresh', label: `Profile updated ${months} mo ago` };
  if (person.updatedDaysAgo < OUTDATED_FROM_DAYS) return { level: 'neutral', label: `Profile ${months} mo old` };
  return { level: 'stale', label: `Profile ${months} mo old` };
}

export interface RankedPerson {
  person: TalentProfile;
  result: TalentMatch;
}

/**
 * Which group someone is sorted into for a ranking mode.
 * Balanced: bench with matching skills, then people who want to grow, then the rest.
 * Fit now: bench with matching skills, then everyone else by skill. Growth: people who want to grow first.
 */
export function groupFor(r: TalentMatch, mode: RankMode): Priority {
  if (mode === 'fit') return r.priority === 0 ? 0 : 2;
  if (mode === 'growth') return r.priority === 1 ? 0 : r.priority === 0 ? 1 : 2;
  return r.priority;
}

/** Everyone, in priority groups, best match first within a group, for one open role. */
export function rank(people: TalentProfile[], ticket: RoleNeed, mode: RankMode = 'balanced'): RankedPerson[] {
  return people
    .map((person) => ({ person, result: score(person, ticket) }))
    .sort(
      (a, b) =>
        groupFor(a.result, mode) - groupFor(b.result, mode) ||
        pctFor(b.result, mode) - pctFor(a.result, mode) ||
        // Same group and score: whoever is on the bench first.
        Number(b.result.status.kind === 'bench') - Number(a.result.status.kind === 'bench'),
    );
}

export { TODAY };
