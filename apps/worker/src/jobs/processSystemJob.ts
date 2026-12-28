import type { Job } from 'bullmq';
import { HEARTBEAT } from '../scheduler';

export async function processSystemJob(job: Pick<Job, 'name'>) {
  if (job.name !== HEARTBEAT) throw new Error(`Unknown system job: ${job.name}`);
  return { ok: true };
}
