// Recreates the fitcore_e2e database, then runs the database tests of the web app on it.
import { execFileSync } from 'node:child_process';
import pg from 'pg';
import { ADMIN_URL, testEnv } from './env';

if (!/^(localhost|127\.0\.0\.1)$/.test(new URL(ADMIN_URL).hostname)) {
  throw new Error('End-to-end tests only run against a local database');
}
const client = new pg.Client({ connectionString: ADMIN_URL });
await client.connect();
await client.query('DROP DATABASE IF EXISTS fitcore_e2e WITH (FORCE)');
await client.query('CREATE DATABASE fitcore_e2e');
await client.end();

const run = (...args: string[]) =>
  execFileSync('pnpm', args, { stdio: 'inherit', cwd: '..', env: { ...process.env, ...testEnv } });
run('--filter', '@fitcore/db', 'run', 'deploy');
run('--filter', '@fitcore/db', 'run', 'seed');
run('--filter', '@fitcore/web', 'exec', 'vitest', 'run', '--config', 'vitest.db.config.ts');
