import type { OpenRole } from '../../shared/types';

/**
 * Reading requests written as a staffing ticket template ("Client: …",
 * "Skills/Roles:" with numbered roles), like the mock requests in
 * docs/mock-requests and the Slack ticket sample. Free-text requests have
 * none of this, and the parser falls back to its keyword rules.
 */

/** Template labels, as the keys `readLabels` returns. Longer labels first. */
const LABELS: [RegExp, string][] = [
  [/^allocation/, 'alloc'],
  [/^client/, 'client'],
  [/^contact/, 'contact'],
  [/^domain/, 'domain'],
  [/^duration/, 'dur'],
  [/^language/, 'lang'],
  [/^likelihood/, 'likelihood'],
  [/^location/, 'loc'],
  [/^priority/, 'priority'],
  [/^project/, 'project'],
  [/^skills\s*\/\s*roles|^roles/, 'roles'],
  [/^start/, 'start'],
  [/^team/, 'team'],
];

/** "*Priority case (priority account + matches our offering): Y" → ['priority case', 'Y'] */
function labelLine(line: string): [string, string] | null {
  const m = line.match(/^\s*\*?\s*([A-Za-z][A-Za-z /&-]*?)\s*(?:\([^)]*\))?\s*:\s*(.*)$/);
  if (!m) return null;
  const key = LABELS.find(([re]) => re.test(m[1].toLowerCase()))?.[1];
  return key ? [key, m[2].trim()] : null;
}

/** The template fields that have a value, by key (client, start, alloc…). */
export function readLabels(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split('\n')) {
    const hit = labelLine(line);
    if (hit && hit[1] && !(hit[0] in out)) out[hit[0]] = hit[1];
  }
  return out;
}

/** One numbered role under "Skills/Roles", with its bullet points. */
export interface RoleBlock {
  title: string;
  bullets: string[];
}

/** The numbered roles under "Skills/Roles", or [] if the request has no such list. */
export function roleBlocks(text: string): RoleBlock[] {
  const lines = text.split('\n');
  // "Skills/Roles:" or, as in the Slack template, "*Skills/Roles (open)" without a colon.
  const start = lines.findIndex((l) => labelLine(l)?.[0] === 'roles' || /^\s*\*?\s*skills\s*\/\s*roles\b/i.test(l));
  if (start < 0) return [];
  const blocks: RoleBlock[] = [];
  for (const line of lines.slice(start + 1)) {
    const label = labelLine(line);
    if (label && label[0] !== 'roles') break;
    const numbered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    const bullet = line.match(/^\s*[*•-]\s+(.+)$/);
    if (numbered) blocks.push({ title: numbered[1].trim(), bullets: [] });
    else if (bullet && blocks.length) blocks[blocks.length - 1].bullets.push(bullet[1].trim());
  }
  return blocks;
}

const SENIORITY = /^(lead|senior|mid|junior)\b[\s-]*/i;

/** "Lead product designer" → Lead; "Service Designer, senior" → Senior; otherwise from "7+ years". */
export function seniorityOf(block: RoleBlock): string {
  const t = block.title.toLowerCase();
  if (/\blead\b/.test(t)) return 'Lead';
  if (/\bsenior\b/.test(t)) return 'Senior';
  if (/\bmid\b/.test(t)) return 'Mid';
  if (/\bjunior\b/.test(t)) return 'Junior';
  const years = block.bullets.join(' ').match(/(\d+)\+?\s*years/);
  if (!years) return '';
  const n = Number(years[1]);
  return n >= 5 ? 'Senior' : n >= 3 ? 'Mid' : 'Junior';
}

/** "Lead product designer" → "Product Designer"; "Service Designer, senior" → "Service Designer". */
export function roleTitleOf(block: RoleBlock): string {
  const name = block.title.split(',')[0].replace(SENIORITY, '').trim();
  return name.replace(/(^|[\s/-])([a-z])/g, (_, before: string, letter: string) => before + letter.toUpperCase());
}

/** Turns the numbered roles into open roles; `skillsOf` reads must-haves and nice-to-haves from the bullets. */
export function rolesFrom(
  blocks: RoleBlock[],
  skillsOf: (bullets: string[]) => Pick<OpenRole, 'must' | 'nice'>,
): OpenRole[] {
  return blocks.map((b, i) => ({
    id: `req-${i + 1}`,
    role: roleTitleOf(b),
    sen: seniorityOf(b),
    ...skillsOf(b.bullets),
  }));
}

const MONTH_NAMES = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * A start date as the ticket writes it. "1 February 2027" → { date: '01.02.2027' };
 * "March 2027" or "early February 2027" → { month: [3, 2027] } (the day is unclear).
 */
export function readStart(value: string): { date?: string; month?: [number, number] } {
  const eu = value.match(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/);
  if (eu) return { date: `${pad(Number(eu[1]))}.${pad(Number(eu[2]))}.${eu[3]}` };
  const m = value.toLowerCase().match(/(?:(\d{1,2})(?:st|nd|rd|th)?\s+)?([a-z]{3})[a-z]*\.?\s+(\d{4})/);
  const month = m ? MONTH_NAMES.indexOf(m[2]) + 1 : 0;
  if (!m || !month) return {};
  if (m[1] && !/tbd|probably|early|late|mid/.test(value.toLowerCase())) {
    return { date: `${pad(Number(m[1]))}.${pad(month)}.${m[3]}` };
  }
  return { month: [month, Number(m[3])] };
}

/** The percentages in an allocation text, each once: "Designers 100% …, then 60%" → ['100%', '60%']. */
export function percents(value: string): string[] {
  return [...new Set([...value.matchAll(/(\d{1,3})\s*%/g)].map((m) => `${m[1]}%`))];
}
