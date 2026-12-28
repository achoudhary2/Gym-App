import { expect, it } from 'vitest';
import { normalizeIndianMobile } from './phone';

it.each(['9876543210', '09876543210', '919876543210', '+91 98765-43210', ' 98765 43210 '])(
  'normalises %s',
  (input) => expect(normalizeIndianMobile(input)).toBe('+919876543210'),
);
it.each(['', '12345', '5876543210', '+14155550123', '98765432101', 'abcdefghij'])(
  'rejects "%s"',
  (input) => expect(normalizeIndianMobile(input)).toBeNull(),
);
it('keeps numbers that themselves start with 91', () => {
  expect(normalizeIndianMobile('9198765432')).toBe('+919198765432');
});
