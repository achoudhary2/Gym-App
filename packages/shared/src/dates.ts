import { DEFAULT_TIMEZONE } from './constants';

const DAY_MS = 86_400_000;

/** Calendar date (YYYY-MM-DD) of an instant, as seen in the given timezone. */
export function localDate(instant: Date, timeZone: string = DEFAULT_TIMEZONE): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** UTC-midnight Date for a calendar date: the form Prisma expects for @db.Date columns. */
export function toDbDate(date: string): Date {
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new RangeError(`Invalid calendar date: ${date}`);
  }
  return parsed;
}

export function addDays(date: string, days: number): string {
  return new Date(toDbDate(date).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

const WEEKDAY_ORDER = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

export const weekdayOf = (date: string) =>
  WEEKDAY_ORDER[toDbDate(date).getUTCDay()] as (typeof WEEKDAY_ORDER)[number];
