import type { Ticket } from '../../shared/types';
import { roleLabel } from '../../shared/ticket';
import type { RankedPerson } from '../talent/match';

/** How many people per role the chatbot sees. */
export const TOP_N = 5;

const line = (label: string, value: string) => (value.trim() ? `${label}: ${value.trim()}` : '');

/**
 * What the user sees right now, as plain text for the chatbot's system prompt.
 * Only fictional ticket and people data from the app; nothing else is sent.
 */
export function buildContext(step: number, ticket: Ticket | null, rankings: RankedPerson[][], raw = ''): string {
  const stepName = ['', 'Request (pasting the client request)', 'Ticket (editing the ticket)', 'Published'][step] || '';
  const out: string[] = [`Current step: ${stepName}`];

  if (!ticket) {
    if (raw.trim()) out.push('', 'Request text so far:', raw.trim().slice(0, 3000));
    return out.join('\n');
  }

  out.push(
    '',
    '### Ticket',
    ...[
      line('Client', ticket.client),
      line('Project', ticket.project),
      line('Domain', ticket.domain),
      line('Priority case', ticket.priority),
      line('Likelihood', ticket.likelihood),
      line('Start', ticket.start),
      line('Allocation', ticket.alloc),
      line('Duration', ticket.dur),
      line('Location', ticket.loc),
      line('Language', ticket.lang),
      line('Team', ticket.team),
      line('Contact', ticket.contact),
    ].filter(Boolean),
  );
  const empty = (['client', 'project', 'domain', 'start', 'alloc', 'dur', 'loc', 'lang'] as const).filter(
    (k) => !ticket[k].trim(),
  );
  if (empty.length) out.push(`Empty fields: ${empty.join(', ')}`);

  ticket.roles.forEach((role, i) => {
    out.push(
      '',
      `### Role ${i + 1}: ${roleLabel(role)}`,
      `Must-have: ${role.must.join(', ') || '(none)'}`,
      `Nice-to-have: ${role.nice.join(', ') || '(none)'}`,
    );
    const ranked = (rankings[i] || []).slice(0, TOP_N);
    if (!ranked.length) return;
    out.push(`Top ${ranked.length} matches (best first):`);
    ranked.forEach(({ person, result }, n) => {
      const reasons = result.reasons.map((r) => r.text).join('; ');
      out.push(
        `${n + 1}. ${person.name}, ${person.title}, ${person.location}. Match ${result.pct}%. ` +
          `${result.status.text}. Availability: ${result.availability}. ` +
          `Skills: ${person.skills.join(', ')}. Languages: ${person.languages.join(', ')}.` +
          (reasons ? ` Why: ${reasons}.` : ''),
      );
    });
  });

  return out.join('\n');
}
