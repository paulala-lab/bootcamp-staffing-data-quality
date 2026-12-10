/** "Today" is fixed for the demo, so scores and freshness stay stable. */
export const TODAY = new Date(2026, 11, 9);

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const DAY_MS = 864e5;

/** "4 Jan 2027" */
export function formatDate(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "4 Jan" */
export function formatDayMonth(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** Parses a ticket start date: "04.01.2027" / "4.1.2027" (what the ticket uses) or "4 Jan 2027". Returns null for anything else. */
export function parseTicketDate(text: string): Date | null {
  const eu = (text || '').match(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/);
  if (eu) {
    const [day, month, year] = [Number(eu[1]), Number(eu[2]), Number(eu[3])];
    const d = new Date(year, month - 1, day);
    return d.getMonth() === month - 1 && d.getDate() === day ? d : null;
  }
  const m = (text || '').match(/(\d{1,2}) (\w{3}) (\d{4})/);
  if (!m) return null;
  const month = MONTHS.indexOf(m[2]);
  if (month < 0) return null;
  return new Date(Number(m[3]), month, Number(m[1]));
}
