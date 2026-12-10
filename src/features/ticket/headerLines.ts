import type { Ticket } from '../../shared/types';
import { parseLanguages } from './languages';

export interface HeaderLines {
  /** "UX Designer"; 2 roles: "UX Designer + AI Engineer"; more: "Product Designer + 3 more roles" */
  title: string;
  /** "Munich, hybrid · Senior · English, German (nice-to-have) · 60% FTE", leaving out what isn't filled */
  subtitle: string;
  /** "Automotive OEM (confidential)", empty if no client */
  client: string;
}

/** "English, German (nice-to-have)" */
export function languagesShort(text: string): string {
  const langs = parseLanguages(text);
  const must = langs.filter((l) => l.mandatory).map((l) => l.name);
  const nice = langs.filter((l) => !l.mandatory).map((l) => l.name);
  return [...must, ...(nice.length ? [`${nice.join(', ')} (nice-to-have)`] : [])].join(', ');
}

/** The header's starting text, drafted from the ticket until the user saves their own. */
export function headerLines(t: Ticket): HeaderLines {
  const roles = t.roles.map((r) => r.role.trim()).filter(Boolean);
  const seniority = t.roles.map((r) => r.sen).filter(Boolean);
  const alloc = t.alloc.trim();
  // Up to 2 roles fit on one line; with more, name the first and count the rest, and leave seniority to the role cards.
  const many = roles.length > 2;
  return {
    title: !roles.length ? 'New ticket' : many ? `${roles[0]} + ${roles.length - 1} more roles` : roles.join(' + '),
    subtitle: [t.loc.trim(), !many && seniority.join(' + '), languagesShort(t.lang), alloc && `${alloc} FTE`]
      .filter(Boolean)
      .join(' · '),
    client: t.client.trim(),
  };
}
