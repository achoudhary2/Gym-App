import { expect, it } from 'vitest';
import { feeStatus, renewedUntil } from './fees';

it.each([
  ['2027-02-01', 'PAID', 34],
  ['2027-01-05', 'DUE_SOON', 7],
  ['2026-12-29', 'DUE_SOON', 0],
  ['2026-12-28', 'OVERDUE', -1],
  ['2026-12-22', 'OVERDUE', -7],
  ['2026-12-21', 'EXPIRED', -8],
] as const)('paid until %s is %s', (until, status, daysLeft) => {
  expect(feeStatus(until, '2026-12-29', 7)).toEqual({ status, daysLeft });
});

it('extends from the later of today and the paid date', () => {
  expect(renewedUntil('2027-01-05', '2026-12-29', 30)).toBe('2027-02-04');
  expect(renewedUntil('2026-12-01', '2026-12-29', 30)).toBe('2027-01-28');
});
