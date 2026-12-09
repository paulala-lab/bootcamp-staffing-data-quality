import { TODAY } from '../../shared/dates';
import type { ComboOption } from './ComboInput';

/** Suggestions behind each field's chevron. All fictional: the repo is public. */
const list = (...values: string[]): ComboOption[] => values.map((value) => ({ value }));

export const LIKELIHOOD = list('25%', '50%', '75%', '100%');
export const ALLOCATION = list('20%', '40%', '60%', '80%', '100%');
export const DURATION = list('1 month', '3 months', '6 months', '9 months', '12 months');
export const LOCATIONS = list('Munich, hybrid', 'Munich', 'Berlin, hybrid', 'Helsinki, hybrid', 'Stockholm, hybrid', 'Remote');
export const ROLES = list('UX Designer', 'Service Designer', 'Software Engineer', 'AI Engineer', 'Product Manager');
export const LANGUAGES = ['English', 'German', 'Finnish', 'Swedish', 'French', 'Spanish'];

/** "04.01.2027" */
export const euDate = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;

/** The next six Mondays after today. */
export function startDates(from: Date = TODAY): ComboOption[] {
  const d = new Date(from);
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
  return Array.from({ length: 6 }, (_, i) => ({
    value: euDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i * 7)),
  }));
}
