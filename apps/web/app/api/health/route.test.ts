import { beforeEach, expect, it, vi } from 'vitest';

const queryRaw = vi.hoisted(() => vi.fn());
vi.mock('@fitcore/db', () => ({ getPrisma: () => ({ $queryRaw: queryRaw }) }));

import { GET } from './route';

beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));

it('returns 200 when the database answers', async () => {
  queryRaw.mockResolvedValueOnce([]);
  const res = await GET();
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ status: 'ok' });
});

it('returns 503 without leaking the error', async () => {
  queryRaw.mockRejectedValueOnce(new Error('password authentication failed'));
  const res = await GET();
  expect(res.status).toBe(503);
  expect(await res.json()).toEqual({ status: 'unavailable' });
});
