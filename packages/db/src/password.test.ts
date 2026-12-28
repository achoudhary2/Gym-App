import { expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password';

it('verifies only the right password and salts every hash', async () => {
  const [a, b] = await Promise.all([hashPassword('correct horse'), hashPassword('correct horse')]);
  expect(a).not.toBe(b);
  expect(await verifyPassword('correct horse', a)).toBe(true);
  expect(await verifyPassword('wrong horse', a)).toBe(false);
});

it('rejects missing and malformed hashes', async () => {
  expect(await verifyPassword('x', null)).toBe(false);
  expect(await verifyPassword('x', 'plain-text')).toBe(false);
});
