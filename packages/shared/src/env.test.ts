import { expect, it } from 'vitest';
import { z } from 'zod';
import { parseEnv } from './env';

const schema = z.object({ A_URL: z.url(), B: z.string().min(1) });

it('returns parsed values', () => {
  expect(parseEnv(schema, { A_URL: 'redis://localhost:6379', B: 'x' }).B).toBe('x');
});
it('names every bad variable without leaking values', () => {
  expect(() => parseEnv(schema, { A_URL: 'secret-value' })).toThrow(/A_URL, B$/);
  expect(() => parseEnv(schema, { A_URL: 'secret-value' })).not.toThrow(/secret-value/);
});
