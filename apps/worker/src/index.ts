import { Queue, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { readEnv } from './env';
import { processSystemJob } from './jobs/processSystemJob';
import { registerSchedules, SYSTEM_QUEUE } from './scheduler';

const { REDIS_URL } = readEnv();
// BullMQ workers require maxRetriesPerRequest: null for their blocking connection.
const connection = new Redis(REDIS_URL, { maxRetriesPerRequest: null });

let lastError = '';
connection.on('error', (error) => {
  if (error.message === lastError) return; // log once, not on every retry
  lastError = error.message;
  console.error(`[worker] Redis unavailable, retrying: ${error.message || 'connection refused'}`);
});
connection.on('ready', () => {
  lastError = '';
  console.log('[worker] connected to Redis');
});

const queue = new Queue(SYSTEM_QUEUE, { connection });
const worker = new Worker(SYSTEM_QUEUE, processSystemJob, { connection });
queue.on('error', () => {}); // already reported by the connection handler
worker.on('error', () => {});
worker.on('completed', (job) => console.log(`[worker] ${job.name} done`));
worker.on('failed', (job, error) => console.error(`[worker] ${job?.name} failed:`, error.message));

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  // Let the current job finish, but never hang when Redis is down.
  setTimeout(() => process.exit(0), 5_000).unref();
  await worker.close();
  await queue.close();
  connection.disconnect();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

console.log('[worker] starting');
await registerSchedules(queue);
console.log('[worker] schedules registered');
