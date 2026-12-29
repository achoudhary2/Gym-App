import { addDays } from '@fitcore/shared';

export type FeeStatus = 'PAID' | 'DUE_SOON' | 'OVERDUE' | 'EXPIRED';
const DUE_SOON_DAYS = 7;

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** Fee status from the last paid day. Dates are YYYY-MM-DD in the gym's timezone. */
export function feeStatus(paidUntil: string, today: string, graceDays: number) {
  const daysLeft = daysBetween(today, paidUntil);
  let status: FeeStatus = 'PAID';
  if (daysLeft < -graceDays) status = 'EXPIRED';
  else if (daysLeft < 0) status = 'OVERDUE';
  else if (daysLeft <= DUE_SOON_DAYS) status = 'DUE_SOON';
  return { status, daysLeft };
}

/** Paying early keeps the days already paid for; paying late starts from today. */
export const renewedUntil = (paidUntil: string, today: string, durationDays: number) =>
  addDays(paidUntil > today ? paidUntil : today, durationDays);
