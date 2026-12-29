import { expect, test } from '@playwright/test';
import { STAFF_PASSWORD } from './env';
import { prisma } from './helpers';

test('the owner sends a UPI request and marks the fee as paid', async ({ page }) => {
  // Demo numbers are not real, so they never get a WhatsApp link. This one gets a valid number.
  await prisma.user.update({ where: { id: 'seed-user-6' }, data: { phone: '+917000066006' } });
  await page.goto('/staff-login');
  await page.getByLabel('Email').fill('owner@example.com');
  await page.getByLabel('Password').fill(STAFF_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Members and fees' })).toBeVisible();

  const due = page.getByRole('listitem', { name: 'Demo Member 06' });
  await expect(due.getByText('Due soon')).toBeVisible();
  await expect(due.getByRole('link', { name: 'Send UPI on WhatsApp' })).toBeHidden();
  await page.getByRole('textbox', { name: 'Gym UPI ID' }).fill('not a upi id');
  await page.getByRole('button', { name: 'Save UPI ID' }).click();
  await expect(page.getByText('Enter a UPI ID such as name@bank')).toBeVisible();
  await page.getByRole('textbox', { name: 'Gym UPI ID' }).fill('test@upi');
  await page.getByRole('button', { name: 'Save UPI ID' }).click();

  const link = due.getByRole('link', { name: 'Send UPI on WhatsApp' });
  await expect(link).toHaveAttribute('href', /^https:\/\/wa\.me\/91\d+\?text=.*test%40upi/);
  await due.getByText('Payment QR').click();
  await expect(due.getByAltText('UPI QR code for ₹1,500')).toBeVisible();

  const refused = page.getByRole('listitem', { name: 'Demo Member 10' });
  await expect(refused.getByText('Did not agree to these WhatsApp messages')).toBeVisible();
  await expect(refused.getByRole('link', { name: 'Send UPI on WhatsApp' })).toBeHidden();

  await due.getByRole('button', { name: 'Mark as paid' }).click();
  await expect(due.getByText('Paid', { exact: true })).toBeVisible();
  await expect(due.getByRole('button', { name: 'Mark as paid' })).toBeHidden();
});
