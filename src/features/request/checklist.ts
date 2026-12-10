import type { ParseResult } from '../../shared/types';
import { parseRequest } from '../ticket/parseRequest';

/** found = the request says it, unclear = it says something vague, missing = it says nothing. */
export type CheckStatus = 'found' | 'unclear' | 'missing';

export interface CheckItem {
  id: CheckId;
  label: string;
  status: CheckStatus;
  /** What was found, or why it is unclear. Empty when missing. */
  detail: string;
}

/** What staffing needs to know, in the order of the team's Slack staffing-ticket template. */
const FIELDS = {
  client: { label: 'Client', match: /^client\b/ },
  project: { label: 'Project', match: /^project\b/ },
  domain: { label: 'Domain', match: /^domain\b/ },
  priority: { label: 'Priority case', match: /^priority/ },
  start: { label: 'Start date', match: /^start/ },
  dur: { label: 'Duration', match: /^(duration|length)\b/ },
  roles: { label: 'Roles and seniority', match: /^(skills|roles?\b|experience)/ },
  alloc: { label: 'Allocation', match: /^allocation/ },
  lang: { label: 'Language', match: /^languages?\b/ },
  loc: { label: 'Location', match: /^location/ },
  likelihood: { label: 'Likelihood', match: /^likelihood/ },
  contact: { label: 'Contact', match: /^contact/ },
};
type CheckId = keyof typeof FIELDS;
const IDS = Object.keys(FIELDS) as CheckId[];

/** Template fields the checklist doesn't show. Recognised so their lines don't run into the field above. */
const OTHER_FIELDS = /^(staffing ticket|team|proposal|salesforce|profitab|end price|price|dl\b|deadline|ping)/;

/** A value that says the answer isn't known yet. */
const VAGUE = /^(tbd|tba|tbc|unknown|unclear|open|depends|not sure|maybe|\?|-)/i;
const SENIORITY = /\b(junior|mid|senior|lead|principal|expert)\b/i;

/**
 * Checks the request text live against what staffing needs.
 * Reads the Slack template's "Field: value" lines where they exist; for anything written
 * as free text it falls back to the same parser as "Create ticket".
 */
export function checklist(text: string): CheckItem[] {
  if (!text.trim()) return IDS.map((id) => ({ id, label: FIELDS[id].label, status: 'missing', detail: '' }));
  const fields = templateFields(text);
  const parsed = parseRequest(text);
  const fallback = fromFreeText(text, parsed);
  const asked = new Set(parsed.questions.map((q) => q.id));
  return IDS.map((id) => {
    const value = fields.get(id);
    const result = value === undefined ? fallback[id] : fromTemplate(id, value);
    // The ticket step asks about this field, so it isn't settled yet, even when the template fills it in.
    const ask = ASKED[id];
    if (ask && asked.has(ask[0]) && result.status === 'found') return { id, label: FIELDS[id].label, ...unclear(ask[1]) };
    // A role the ticket step can't give a seniority to is unclear, as on the ticket.
    const noSeniority = id === 'roles' ? parsed.ticket.roles.filter((r) => r.role && !r.sen).map((r) => r.role) : [];
    if (noSeniority.length && result.status === 'found') {
      return { id, label: FIELDS[id].label, ...unclear(short(`Seniority not given for ${noSeniority.join(', ')}`)) };
    }
    return { id, label: FIELDS[id].label, ...result };
  });
}

/** Ticket-step questions that mean a field is still unclear, with the reason the checklist shows. */
const ASKED: Partial<Record<CheckId, [string, string]>> = {
  start: ['start', 'Exact date to confirm'],
  alloc: ['alloc', 'Not one clear figure'],
  dur: ['dur', 'Not decided yet'],
  loc: ['remote', 'On-site days unclear'],
};

type Result = Pick<CheckItem, 'status' | 'detail'>;
const found = (detail: string): Result => ({ status: 'found', detail });
const unclear = (detail: string): Result => ({ status: 'unclear', detail });
const missing: Result = { status: 'missing', detail: '' };

/**
 * Splits a Slack ticket into its fields. A field starts at a line like "*Client: Acme"
 * (or a bare "*Skills/Roles (open)") and runs until the next field, so multi-line values
 * such as the roles list stay together. Returns only the fields that appear.
 */
export function templateFields(text: string): Map<CheckId, string> {
  const fields = new Map<CheckId, string>();
  let current: CheckId | null = null;
  for (const line of text.split('\n')) {
    const bare = line.replace(/^[\s*•·\-]+/, '');
    const labelled = bare.match(/^([^:\n]{2,60}?)\s*:\s*(.*)$/);
    const label = (labelled ? labelled[1] : bare).toLowerCase().trim();
    const id = IDS.find((key) => FIELDS[key].match.test(label));
    if (id && (labelled || bare.length < 40)) {
      current = id;
      const value = labelled ? labelled[2] : '';
      fields.set(id, fields.has(id) ? `${fields.get(id)}\n${value}` : value);
    } else if (labelled && OTHER_FIELDS.test(label)) {
      current = null;
    } else if (current) {
      fields.set(current, `${fields.get(current)}\n${line}`);
    }
  }
  for (const [id, value] of fields) fields.set(id, tidy(value));
  return fields;
}

function fromTemplate(id: CheckId, value: string): Result {
  if (!value) return missing;
  if (VAGUE.test(value)) return unclear(firstLine(value));
  if (id !== 'roles') return found(firstLine(value));

  // Roles: name the numbered roles, and check each kind of role has a seniority.
  const roles = value
    .split('\n')
    .map((l) => l.match(/^\s*\d+\s*[.)]\s*(.+)/)?.[1])
    .filter((r): r is string => !!r);
  const summary = roles.length > 1 ? `${roles.length} roles: ${roles.join('; ')}` : firstLine(roles[0] || value);
  return SENIORITY.test(value) ? found(short(summary)) : unclear(short(`${summary}. Seniority not given`));
}

/** The checklist for a request written as free text, using the ticket parser. */
function fromFreeText(text: string, { ticket: t, questions }: ParseResult): Record<CheckId, Result> {
  const s = text.toLowerCase();
  const asked = (id: string) => questions.some((q) => q.id === id);
  const role = t.roles[0];
  const or = (value: string, vague = ''): Result => (value ? found(value) : vague ? unclear(vague) : missing);
  const skills = role.must.length ? ` · ${role.must.join(', ')}` : '';

  return {
    client: or(t.client),
    project: or(t.project ? short(t.project) : ''),
    domain: or(t.domain),
    priority: or(t.priority),
    start: or(t.start, asked('start') ? 'Two different dates mentioned' : ''),
    dur: or(t.dur, /\btbd\b|\btba\b|open[- ]ended|longer|not sure/.test(s) ? 'Not decided yet' : ''),
    roles: or(role.role && role.sen ? `${role.sen} ${role.role}${skills}` : '', role.role ? `${role.role}${skills}. Seniority not given` : ''),
    alloc: or(t.alloc, asked('alloc') ? 'Given as a range' : ''),
    // The parser assumes English when nothing is said, so only count a language that is named.
    lang: or(/english|german|finnish|swedish|language/.test(s) ? t.lang : ''),
    loc: or(asked('remote') ? '' : t.loc, asked('remote') ? 'On-site days unclear' : ''),
    likelihood: or(t.likelihood),
    contact: or(t.contact),
  };
}

/** Slack links "[@name](url)" become "@name"; blank lines and trailing spaces go. */
const tidy = (value: string) =>
  value
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n');

const firstLine = (value: string) => short(value.split('\n')[0].replace(/^[*•·\-\s]+/, ''));
const short = (value: string, max = 80) => (value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value);
