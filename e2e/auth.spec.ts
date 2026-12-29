import { expect, test } from '@playwright/test';
import { STAFF_PASSWORD } from './env';
import { signInByPhone } from './helpers';

test('signed-out visitors cannot open any area', async ({ page }) => {
  for (const [path, login] of [
    ['/today', '/login'],
    ['/onboarding', '/login'],
    ['/assistant', '/login'],
    ['/profile', '/login'],
    ['/trainer', '/staff-login'],
    ['/admin', '/staff-login'],
  ] as const) {
    await page.goto(path);
    await expect(page).toHaveURL(login);
  }
});

test('a wrong code is refused', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Mobile number').fill('12345');
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(page.getByText('Enter a 10-digit Indian mobile number')).toBeVisible();
  await page.getByLabel('Mobile number').fill('9000000001');
  await page.getByRole('button', { name: 'Send code' }).click();
  await page.getByLabel('6-digit code').fill('000000');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('That code is wrong or has expired')).toBeVisible();
});

test('staff reach only their own area and can sign out', async ({ page }) => {
  await page.goto('/staff-login');
  await page.getByLabel('Email').fill('trainer-1@example.com');
  await page.getByLabel('Password').fill('not-the-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Email or password is wrong')).toBeVisible();
  await page.getByLabel('Password').fill(STAFF_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/trainer');
  await page.goto('/admin');
  await expect(page).toHaveURL('/trainer');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/');
  await page.goto('/trainer');
  await expect(page).toHaveURL('/staff-login');
});

test('a member cannot open staff areas', async ({ page }) => {
  await signInByPhone(page, '9000000002');
  await expect(page).toHaveURL('/onboarding');
  await page.goto('/admin');
  await expect(page).toHaveURL('/onboarding');
});

test('the chat API refuses signed-out callers', async ({ request }) => {
  expect((await request.post('/api/chat', { data: { message: 'hi' } })).status()).toBe(401);
});
