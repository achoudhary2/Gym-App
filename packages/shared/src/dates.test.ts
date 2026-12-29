import { describe, expect, it } from 'vitest';
import { addDays, localDate, toDbDate, weekdayOf } from './dates';

describe('localDate', () => {
  it('uses the Indian calendar day, not the UTC one', () => {
    expect(localDate(new Date('2026-12-28T18:29:59Z'))).toBe('2026-12-28');
    expect(localDate(new Date('2026-12-28T18:30:00Z'))).toBe('2026-12-29');
  });
  it('accepts another timezone', () => {
    expect(localDate(new Date('2026-12-28T18:30:00Z'), 'UTC')).toBe('2026-12-28');
  });
});

describe('addDays', () => {
  it('crosses month, year and leap-day boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
});

describe('toDbDate', () => {
  it('rejects dates that do not exist', () => {
    expect(toDbDate('2026-02-28').toISOString()).toBe('2026-02-28T00:00:00.000Z');
    expect(() => toDbDate('2026-02-30')).toThrow(RangeError);
    expect(() => toDbDate('tomorrow')).toThrow(RangeError);
  });
});

it('names the weekday of a date', () => {
  expect(weekdayOf('2026-12-29')).toBe('TUE');
  expect(weekdayOf('2027-01-03')).toBe('SUN');
});
