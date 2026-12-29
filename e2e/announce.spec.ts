import { expect, test } from '@playwright/test';
import { toDbDate } from '@fitcore/shared';
import { STAFF_PASSWORD } from './env';
import { prisma } from './helpers';

test('the owner writes an announcement and sends it from WhatsApp', async ({ page, context }) => {
  await prisma.user.create({
    data: {
      gymId: 'seed-gym',
      phone: '+917000055005',
      name: 'Kiran Test',
      role: 'MEMBER',
      consents: {
        create: { gymId: 'seed-gym', type: 'WHATSAPP_UTILITY', granted: true, source: 'test' },
      },
      profile: {
        create: {
          gymId: 'seed-gym',
          dob: toDbDate('1996-04-12'),
          sex: 'MALE',
          heightCm: 170,
          startWeightKg: 70,
          goal: 'GENERAL',
          activityLevel: 'LIGHT',
          experience: 'BEGINNER',
          dietType: 'VEG',
        },
      },
    },
  });
  // Nothing leaves this computer during the test.
  await context.route('https://wa.me/**', (route) => route.fulfill({ body: 'WhatsApp' }));
  await page.goto('/staff-login');
  await page.getByLabel('Email').fill('owner@example.com');
  await page.getByLabel('Password').fill(STAFF_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('link', { name: 'Announce' }).click();

  await page.getByLabel('Type').selectOption('OFFER');
  await expect(page.getByRole('button', { name: 'Prepare for 0 members' })).toBeVisible();
  await page.getByLabel('Type').selectOption('NEWS');
  await page.getByLabel('Message').fill('We open at 7 am tomorrow.');
  await expect(page.getByText('Hi Asha, a message from')).toBeVisible();
  await page.getByRole('button', { name: /^Prepare for/ }).click();

  const item = page.getByRole('listitem').filter({ hasText: 'We open at 7 am tomorrow.' }).first();
  const open = item.getByRole('link', { name: 'Open WhatsApp for Kiran Test' });
  await expect(open).toHaveAttribute('href', /^https:\/\/wa\.me\/917000055005\?text=Hi%20Kiran/);
  await open.click();
  await expect(item.getByRole('link', { name: 'Open again for Kiran Test' })).toBeVisible();
  await expect(item.getByRole('link', { name: 'Share to a WhatsApp group' })).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\/\?text=/,
  );
});

test('the owner adds a plan, and visitors see it', async ({ page }) => {
  await page.goto('/staff-login');
  await page.getByLabel('Email').fill('owner@example.com');
  await page.getByLabel('Password').fill(STAFF_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('link', { name: 'Settings' }).click();
  const plan = page.getByRole('listitem', { name: 'New plan' });
  await plan.getByLabel('Plan', { exact: true }).fill('Student month');
  await plan.getByLabel('Price in ₹').fill('899');
  await plan.getByRole('button', { name: 'Add plan' }).click();
  await expect(page.getByRole('listitem', { name: 'Student month' })).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Student month' })).toBeVisible();
  await expect(page.getByText('₹899', { exact: true })).toBeVisible();
});
