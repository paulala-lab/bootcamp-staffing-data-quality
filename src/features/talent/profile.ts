import type { MatchResult, Person } from '../../shared/types';

/** 1 = learning, 2 = solid, 3 = expert. */
export type Level = 1 | 2 | 3;

export const LEVEL_LABEL: Record<Level, string> = { 1: 'learning', 2: 'solid', 3: 'expert' };

/** Something the person wants to do more of. `about` lists the skills, domains or kinds of work it relates to. */
export interface Goal {
  text: string;
  about: string[];
}

export interface Project {
  name: string;
  domain: string;
  year: number;
  role: string;
  skills: string[];
}

/**
 * The talent area's richer view of a person. It extends the shared `Person`
 * so nothing outside this folder has to change.
 */
export interface TalentProfile extends Person {
  years: number;
  bio: string;
  /** Level for skills in `skills`. Missing means solid. */
  level: Record<string, Level>;
  /**
   * How much they want to work with a skill, including ones they don't have yet.
   * Missing means: high for `growthGoals`, otherwise medium for skills they have and low for the rest.
   */
  interest: Record<string, Level>;
  goals: Goal[];
  projects: Project[];
  /** The project they are on now. Missing means they are on the bench. */
  current?: { project: string; until: Date };
  /** When they last came off a project. Only for people on the bench. */
  benchSince?: Date;
}

/** Where someone is now: free on the bench, or on a project until a date. */
export interface Status {
  kind: 'bench' | 'project';
  /** Short text for the card, e.g. "On the bench · 5 wks" or "On Supplier portal until 17 Jan". */
  text: string;
}

/**
 * Who staffing should look at first:
 * 0 = on the bench with matching skills, 1 = wants to grow in what the role needs, 2 = everyone else.
 */
export type Priority = 0 | 1 | 2;

export type Fit = 'ready' | 'growth' | 'partial';

/** One row of the skill vs interest table. */
export interface SkillRow {
  skill: string;
  /** 0 = doesn't have it. */
  level: 0 | Level;
  interest: Level;
  verdict: 'strong' | 'solid' | 'grow' | 'transfer' | 'gap';
  mustHave: boolean;
}

export interface GoalMatch {
  goal: Goal;
  strength: 'strong' | 'fits' | 'none';
  why: string;
}

export interface TalentMatch extends MatchResult {
  /** Score with growth left out: who can do it now. */
  fitPct: number;
  /** Score with growth counted double: who would learn most. */
  growthPct: number;
  fit: Fit;
  mustCovered: number;
  mustTotal: number;
  skills: SkillRow[];
  goals: GoalMatch[];
  /** Projects that share a skill or the domain with the role, most recent first. */
  relevantProjects: Project[];
  status: Status;
  /** Bench with matching skills first, then people who want to grow. */
  priority: Priority;
}
