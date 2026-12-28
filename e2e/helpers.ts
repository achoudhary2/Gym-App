import { createHmac } from 'node:crypto';
import { createPrisma } from '@fitcore/db';
import type { Page } from '@playwright/test';
import { testEnv } from './env';

export const prisma = createPrisma(testEnv.DATABASE_URL);

/** Finds the code by trying all of them against the stored hash, using the test-only secret. */
async function readCode(phone: string) {
  const { codeHash } = await prisma.otpChallenge.findFirstOrThrow({
    where: { phone },
    orderBy: { createdAt: 'desc' },
  });
  for (let i = 0; i < 1_000_000; i++) {
    const code = String(i).padStart(6, '0');
    const hash = createHmac('sha256', testEnv.AUTH_SECRET).update(`otp:${phone}:${code}`);
    if (hash.digest('hex') === codeHash) return code;
  }
  throw new Error('No code matches the stored hash');
}

export async function signInByPhone(page: Page, tenDigits: string) {
  await page.goto('/login');
  await page.getByLabel('Mobile number').fill(tenDigits);
  await page.getByRole('button', { name: 'Send code' }).click();
  await page.getByRole('heading', { name: 'Enter your code' }).waitFor();
  await page.getByLabel('6-digit code').fill(await readCode(`+91${tenDigits}`));
  await page.getByRole('button', { name: 'Continue' }).click();
}
