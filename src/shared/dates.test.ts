import { describe, expect, it } from 'vitest';
import { parseTicketDate } from './dates';

describe('parseTicketDate', () => {
  it('reads European dates, with or without leading zeros', () => {
    expect(parseTicketDate('04.01.2027')).toEqual(new Date(2027, 0, 4));
    expect(parseTicketDate('4.1.2027')).toEqual(new Date(2027, 0, 4));
  });

  it('still reads the older "4 Jan 2027" format', () => {
    expect(parseTicketDate('4 Jan 2027')).toEqual(new Date(2027, 0, 4));
  });

  it('returns null for impossible or unknown dates', () => {
    expect(parseTicketDate('31.02.2027')).toBeNull();
    expect(parseTicketDate('ASAP')).toBeNull();
  });
});
