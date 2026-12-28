import type { Queue } from 'bullmq';

export const SYSTEM_QUEUE = 'system';
export const HEARTBEAT = 'heartbeat';

/** Registers repeatable jobs. Upserting by id means restarts never create duplicates. */
export async function registerSchedules(queue: Pick<Queue, 'upsertJobScheduler'>) {
  await queue.upsertJobScheduler(
    HEARTBEAT,
    { every: 60_000 },
    { name: HEARTBEAT, opts: { removeOnComplete: 10, removeOnFail: 50 } },
  );
}
