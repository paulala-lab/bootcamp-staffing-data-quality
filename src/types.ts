/** A structured staffing ticket. Text fields are empty strings when unknown. */
export interface Ticket {
  client: string;
  /** What the project is and how the work is set up. */
  project: string;
  /** Priority case: '' | 'Yes' | 'No' */
  priority: string;
  /** How likely the deal is to close, e.g. '75%'. */
  likelihood: string;
  role: string;
  /** Seniority: '' | 'Junior' | 'Mid' | 'Senior' | 'Lead' */
  sen: string;
  domain: string;
  start: string;
  alloc: string;
  dur: string;
  loc: string;
  lang: string;
  must: string[];
  nice: string[];
  /** People already staffed, for context. Optional. */
  team: string;
  /** Who to ask about the case. Optional. */
  contact: string;
}

/** Text fields of the ticket that a form input or a question can fill. */
export type TicketField =
  | 'client'
  | 'project'
  | 'domain'
  | 'priority'
  | 'likelihood'
  | 'role'
  | 'sen'
  | 'start'
  | 'alloc'
  | 'dur'
  | 'loc'
  | 'lang'
  | 'team'
  | 'contact';

/** A follow-up question from the assistant. Picking an option fills `field`. */
export interface Question {
  id: string;
  field: TicketField;
  prompt: string;
  options: string[];
}

export interface ParseResult {
  ticket: Ticket;
  questions: Question[];
}

export interface Person {
  name: string;
  title: string;
  location: string;
  skills: string[];
  languages: string[];
  freeFrom: Date;
  /** Available capacity in percent. */
  capacity: number;
  /** Days since the profile was last updated. */
  updatedDaysAgo: number;
  growthGoals: string[];
  alsoProposedFor?: string;
}

/** ok = direct match, tr = transferable skill, gr = growth goal, no = gap */
export type ReasonKind = 'ok' | 'tr' | 'gr' | 'no';

export interface Reason {
  kind: ReasonKind;
  text: string;
}

export interface MatchResult {
  pct: number;
  reasons: Reason[];
  availability: string;
}

export type FreshnessLevel = 'fresh' | 'neutral' | 'stale';

export interface Freshness {
  level: FreshnessLevel;
  label: string;
}
