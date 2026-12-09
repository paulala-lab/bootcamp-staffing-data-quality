import type { Ticket } from '../../shared/types';
import { roleLabel } from '../../shared/ticket';

export interface HeaderLines {
  /** "Senior UX Designer" (several roles: "Senior UX Designer + Mid AI Engineer") */
  title: string;
  /** "Automotive" — the ticket's domain */
  subtitle: string;
}

/** The header's starting text, drafted from the ticket until the user saves their own. */
export function headerLines(t: Ticket): HeaderLines {
  return {
    title: t.roles.length ? t.roles.map(roleLabel).join(' + ') : 'New ticket',
    subtitle: t.domain.trim(),
  };
}
