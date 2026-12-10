/**
 * A staffing ticket saved as a PDF loses its "Label: value" lines: each label becomes a
 * heading on its own line ("START DATE", then "March 2027"), bullet marks disappear and
 * long values wrap. This turns that text back into the ticket template, the same text
 * a pasted ticket has, so the checklist and the ticket parser read both the same way.
 * Text that isn't a ticket comes back unchanged.
 */

/** Headings a ticket PDF uses, and the template label each one stands for. */
const HEADINGS: [RegExp, string][] = [
  [/^staffing ticket$/, 'Title'],
  [/^client$/, 'Client'],
  [/^project( overview)?$/, 'Project'],
  [/^domain$/, 'Domain'],
  [/^priority( case)?$/, 'Priority case'],
  [/^likelihood$/, 'Likelihood'],
  [/^start( date)?$/, 'Start date'],
  [/^duration$/, 'Duration'],
  [/^(skills ?\/ ?roles|roles)$/, 'Skills/Roles'],
  [/^allocation( needed)?$/, 'Allocation needed'],
  [/^languages?$/, 'Language'],
  [/^team$/, 'Team'],
  [/^location$/, 'Location'],
  [/^contact( person)?$/, 'Contact'],
];

const headingOf = (line: string) => HEADINGS.find(([re]) => re.test(line.trim().toLowerCase()))?.[1];

/** A PDF needs this many headings before it is read as a ticket. */
const MIN_HEADINGS = 4;

/**
 * A free-text PDF (a message or brief) wraps its text across lines. Join each paragraph back into one line,
 * so it reads as it would if pasted. A heading in capitals stays on its own line.
 */
function unwrap(lines: string[]): string {
  const out: string[] = [];
  for (const line of lines) {
    const prev = out[out.length - 1];
    if (prev && line && prev !== prev.toUpperCase()) out[out.length - 1] = join(prev, line);
    else out.push(line);
  }
  return out.join('\n');
}

export function pdfToTemplate(text: string): string {
  const lines = text.split('\n').map((l) => l.trim());
  if (lines.filter((l) => headingOf(l)).length < MIN_HEADINGS) return unwrap(lines);

  const out: string[] = [];
  let label = '';
  let body: string[] = [];
  const flush = () => {
    const value = body.filter(Boolean);
    if (!label) out.push(...value);
    else if (label === 'Title') out.push('Title: Staffing ticket', ...value);
    else if (label === 'Project') out.push(...project(value));
    else if (label === 'Skills/Roles') out.push(...roles(value));
    else out.push(`${label}: ${joinAll(value)}`);
    body = [];
  };
  for (const line of lines) {
    const heading = headingOf(line);
    if (heading) {
      flush();
      label = heading;
    } else body.push(line);
  }
  flush();
  return out.join('\n');
}

/** "two-" + "week sprints" → "two-week sprints"; otherwise lines join with a space. */
const join = (a: string, b: string) => (/[A-Za-z]-$/.test(a) ? a + b : `${a} ${b}`);
const joinAll = (lines: string[]) => lines.reduce((acc, l) => (acc ? join(acc, l) : l), '');
const endsSentence = (line: string) => /[.!?:)"”]$/.test(line);
/** "Design system. One design system…": a capital, then a full stop within five words. */
const startsPart = (line: string) => /^[A-Z][^.\s]*(\s+[^.\s]+){0,4}\.(\s|$)/.test(line);

/**
 * The overview, then its parts as bullets. The parts start after the line that ends in
 * a colon ("The work has three parts:"). Each part opens with a short name ("Design
 * system. One design system in…"), so a new part starts where a sentence ends at the
 * end of a line and the next line opens with a sentence of a few words.
 */
function project(lines: string[]): string[] {
  const intro = lines.findIndex((l) => l.endsWith(':'));
  if (intro < 0) return [`Project: ${joinAll(lines)}`];
  const parts: string[] = [];
  for (const line of lines.slice(intro + 1)) {
    const last = parts.length - 1;
    if (last >= 0 && !(endsSentence(parts[last]) && startsPart(line))) parts[last] = join(parts[last], line);
    else parts.push(line);
  }
  return [`Project: ${joinAll(lines.slice(0, intro + 1))}`, '', ...parts.map((p) => `* ${p}`), ''];
}

/**
 * Numbered roles with their requirements as bullets. A line without a full stop just
 * before a numbered role, that doesn't continue a sentence, is a group heading
 * ("AI dashboard build").
 */
function roles(lines: string[]): string[] {
  const out: string[] = ['Skills/Roles:'];
  const numbered = (line: string | undefined) => !!line && /^\d+[.)]\s/.test(line);
  let bullet = -1; // index in `out` of the requirement being read, or -1
  lines.forEach((line, i) => {
    const prev = bullet >= 0 ? out[bullet] : '';
    if (numbered(line)) {
      out.push(line);
      bullet = -1;
    } else if (numbered(lines[i + 1]) && !endsSentence(line) && (bullet < 0 || endsSentence(prev))) {
      out.push('', line);
      bullet = -1;
    } else if (bullet >= 0 && !endsSentence(prev)) {
      out[bullet] = join(prev, line);
    } else {
      out.push(`   * ${line}`);
      bullet = out.length - 1;
    }
  });
  return out;
}
