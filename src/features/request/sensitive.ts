/**
 * Spots real deal data and links the assistant can't open, in the request text.
 * Rule-based and deliberately cautious: it only warns, the user decides.
 */

export type FindingKind = 'price' | 'profit' | 'crm' | 'slack' | 'email';

export interface Finding {
  kind: FindingKind;
  /** The matched text. */
  text: string;
  /** The whole line it's on, so a "Price: …" line can be removed in one go. */
  line: string;
}

const PATTERNS: [FindingKind, RegExp][] = [
  // "End price: 48.000 EUR", "budget 120k", "day rate 950 €"
  ['price', /\b(?:end price|price|budget|day rate|daily rate|rate card|fee)\b[^\n\d]{0,30}\d[\d.,\s]*(?:k|tsd|€|eur|euros?|usd|\$|chf|sek)?/gi],
  // "48.000 EUR", "€ 12,500", "120k€"
  ['price', /(?:€|\$|\b(?:eur|usd|chf|sek)\b)\s?\d[\d.,]*(?:\s?k)?|\b\d[\d.,]*\s?(?:k€|k\s?eur|€|eur\b|euros?\b|usd\b|chf\b|sek\b)/gi],
  // "Profitability: 55-60%", "margin ~40 %"
  ['profit', /\b(?:profitability|margin|gross margin)\b[^\n\d]{0,15}\d{1,3}\s?(?:-\s?\d{1,3}\s?)?%/gi],
  // Salesforce, HubSpot or Pipedrive deal links
  ['crm', /(?:https?:\/\/)?[\w.-]*(?:salesforce\.com|force\.com|hubspot\.com|pipedrive\.com)\/\S*/gi],
  // Links to real colleagues' Slack profiles
  ['slack', /(?:https?:\/\/)?[\w-]+\.slack\.com\/team\/\S+?(?=\)|\s|$)/gi],
  ['email', /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g],
];

/** How each kind is named in the warning. */
export const KIND_LABEL: Record<FindingKind, string> = {
  price: 'prices',
  profit: 'profitability',
  crm: 'CRM links (Salesforce, HubSpot)',
  slack: 'Slack profile links',
  email: 'email addresses',
};

export function findSensitive(text: string): Finding[] {
  const lines = text.split('\n');
  const found: Finding[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    for (const [kind, re] of PATTERNS) {
      for (const m of line.matchAll(re)) {
        const match = m[0].trim().replace(/[).,;]+$/, '');
        // Skip what an earlier, wider match on this line already covers.
        if (!match || found.some((f) => f.line === line && f.text.includes(match))) continue;
        const key = `${kind}:${match}`;
        if (seen.has(key)) continue;
        seen.add(key);
        found.push({ kind, text: match, line });
      }
    }
  }
  return found;
}

/** The distinct kinds found, in a stable order, for the warning sentence. */
export const kindsFound = (findings: Finding[]) => (Object.keys(KIND_LABEL) as FindingKind[]).filter((k) => findings.some((f) => f.kind === k));

/** A line that is only a label and the sensitive value, like "Profitability: 55%" or "Salesforce link: https://…". */
const isFieldLine = (f: Finding) => {
  if (f.kind === 'slack' || f.kind === 'email') return false; // keep "Contact: @name" lines
  const rest = f.line.replace(f.text, '').replace(/[\s*•·:\-–()[\]@]/g, '');
  return rest.length <= 40 && /^[A-Za-z /-]*$/.test(rest);
};

/** Removes what was found. A line that only holds the sensitive value goes entirely; otherwise just the value. */
export function removeSensitive(text: string, findings: Finding[]): string {
  let out = text;
  for (const f of findings) {
    if (isFieldLine(f)) out = out.split('\n').filter((l) => l !== f.line).join('\n');
    else out = out.split(f.text).join('');
  }
  return out
    .replace(/\[([^\]]+)\]\(\s*\)/g, '$1') // "[@name]()" left behind by a removed link
    .replace(/^[\s,.;:]+$/gm, '') // lines left with only punctuation
    .replace(/,\s*,/g, ',') // "a, , b"
    .replace(/[,;]\s*$/gm, '') // dangling comma at a line end
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Services whose links the assistant can't read, and what to do instead. */
const CLOSED_LINKS: [RegExp, string][] = [
  [/(?:https?:\/\/)?(?:docs|drive|slides)\.google\.com\/\S+/i, 'Google Drive'],
  [/(?:https?:\/\/)?[\w-]+\.sharepoint\.com\/\S+|(?:https?:\/\/)?onedrive\.live\.com\/\S+/i, 'SharePoint or OneDrive'],
];

/** The first service whose link is in the text and can't be opened by the assistant, or ''. */
export function closedLinkService(text: string): string {
  return CLOSED_LINKS.find(([re]) => re.test(text))?.[1] ?? '';
}
