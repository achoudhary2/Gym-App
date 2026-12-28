import { expect, it, vi } from 'vitest';
import { readEnv } from './env';
import { processSystemJob } from './jobs/processSystemJob';
import { HEARTBEAT, registerSchedules } from './scheduler';

it('accepts only redis URLs', () => {
  expect(readEnv({ REDIS_URL: 'redis://127.0.0.1:6379' }).REDIS_URL).toContain('6379');
  expect(() => readEnv({ REDIS_URL: 'http://127.0.0.1' })).toThrow(/REDIS_URL/);
  expect(() => readEnv({})).toThrow(/REDIS_URL/);
});

it('registers the heartbeat under a stable id', async () => {
  const upsertJobScheduler = vi.fn();
  await registerSchedules({ upsertJobScheduler });
  expect(upsertJobScheduler).toHaveBeenCalledWith(
    HEARTBEAT,
    { every: 60_000 },
    expect.objectContaining({ name: HEARTBEAT }),
  );
});

it('handles the heartbeat and rejects unknown jobs', async () => {
  await expect(processSystemJob({ name: HEARTBEAT })).resolves.toEqual({ ok: true });
  await expect(processSystemJob({ name: 'nope' })).rejects.toThrow(/Unknown/);
});
