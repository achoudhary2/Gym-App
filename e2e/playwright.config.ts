import { defineConfig, devices } from '@playwright/test';
import { BASE_URL, PORT, testEnv } from './env';

export default defineConfig({
  testDir: '.',
  timeout: 45_000,
  fullyParallel: true,
  reporter: 'list',
  use: {
    ...devices['Pixel 7'],
    baseURL: BASE_URL,
    channel: 'chrome', // the installed browser: Playwright's own download is not on Nexus
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `pnpm --filter @fitcore/web exec next build && pnpm --filter @fitcore/web exec next start --hostname 127.0.0.1 --port ${PORT}`,
    url: BASE_URL,
    env: testEnv,
    timeout: 120_000,
    reuseExistingServer: false,
  },
});
