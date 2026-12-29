import { expect, it } from 'vitest';
import { feeReminderLink, UPI_ID, upiLink } from './fee-reminder';

const fee = {
  gymName: 'FitCore & Co',
  upiId: 'fitcore@okbank',
  amountInr: 1500,
  phone: '+919876543210',
  name: 'Asha',
  planName: 'Monthly',
  dueDate: '28 Dec',
  hasConsent: true,
};

it('fills in the WhatsApp message', () => {
  const url = new URL(feeReminderLink(fee)!);
  expect(url.origin + url.pathname).toBe('https://wa.me/919876543210');
  expect(url.searchParams.get('text')).toContain('Rs 1,500, due 28 Dec');
  expect(url.searchParams.get('text')).toContain('fitcore@okbank');
});
it('gives no link without consent', () => {
  expect(feeReminderLink({ ...fee, hasConsent: false })).toBeNull();
});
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
