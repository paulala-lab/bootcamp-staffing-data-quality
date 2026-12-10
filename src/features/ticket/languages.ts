/**
 * The ticket keeps languages as text, e.g. "English and German" or
 * "English; German nice-to-have". Talent matching reads "and German" as
 * German being required, so mandatory languages are always joined with " and ".
 */
export interface LangChoice {
  name: string;
  mandatory: boolean;
}

const NICE = /\s*nice[- ]to[- ]have\s*$/i;
const names = (part: string) =>
  part
    .split(/,|\band\b/i)
    .map((x) => x.trim())
    .filter(Boolean);

export function parseLanguages(text: string): LangChoice[] {
  const out: LangChoice[] = [];
  for (const part of (text || '').split(';')) {
    const nice = NICE.test(part);
    for (const name of names(part.replace(NICE, ''))) {
      if (!out.some((l) => l.name.toLowerCase() === name.toLowerCase())) out.push({ name, mandatory: !nice });
    }
  }
  return out;
}

export function formatLanguages(choices: LangChoice[]): string {
  const must = choices.filter((l) => l.mandatory).map((l) => l.name);
  const nice = choices.filter((l) => !l.mandatory).map((l) => l.name);
  const parts = [];
  if (must.length) parts.push(must.join(' and '));
  if (nice.length) parts.push(`${nice.join(' and ')} nice-to-have`);
  return parts.join('; ');
}
