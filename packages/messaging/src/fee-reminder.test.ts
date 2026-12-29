import { expect, it } from 'vitest';
import { UPI_ID, upiLink } from './fee-reminder';

const fee = { gymName: 'FitCore & Co', upiId: 'fitcore@okbank', amountInr: 1500 };

it('escapes the gym name in the UPI link', () => {
  expect(upiLink(fee, 'Monthly fee')).toBe(
    'upi://pay?pa=fitcore%40okbank&pn=FitCore%20%26%20Co&am=1500.00&cu=INR&tn=Monthly%20fee',
  );
});
it('checks UPI IDs', () => {
  for (const ok of ['a.b-1@okaxis', '9876543210@ybl']) expect(UPI_ID.test(ok)).toBe(true);
  for (const bad of ['', 'nobank', 'a@', '@ybl', 'a b@ybl', 'a@ybl&am=1']) {
    expect(UPI_ID.test(bad)).toBe(false);
  }
});
