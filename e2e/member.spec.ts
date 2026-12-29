import { expect, test } from '@playwright/test';
import { toDbDate } from '@fitcore/shared';
import { prisma, signInByPhone } from './helpers';

const PHONE = '9000000010';

test('a member uses the day plan, assistant and profile', async ({ page }) => {
  await prisma.user.create({
    data: {
      gymId: 'seed-gym',
      phone: `+91${PHONE}`,
      name: 'Asha Test',
      role: 'MEMBER',
      profile: {
        create: {
          gymId: 'seed-gym',
          dob: toDbDate('1996-04-12'),
          sex: 'FEMALE',
          heightCm: 162,
          startWeightKg: 61,
          goal: 'FAT_LOSS',
          activityLevel: 'LIGHT',
          experience: 'BEGINNER',
          dietType: 'VEG',
          trainingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
          preferredTime: '07:00',
          foodBudget: 200,
        },
      },
    },
  });
  await signInByPhone(page, PHONE);

  await expect(page.getByRole('heading', { name: 'Your target for the day' })).toBeVisible();
  const first = page.getByRole('checkbox').first();
  await first.check();
  await expect(page.getByText(/^1 of \d+ exercises done$/)).toBeVisible();
  await page.reload();
  await expect(first).toBeChecked();
  for (const box of await page.getByRole('checkbox').all()) await box.check();
  const download = page.waitForEvent('download');
  // The phone's own share sheet cannot open here, so check the saved picture instead.
  await page.evaluate(() => Object.defineProperty(navigator, 'canShare', { value: undefined }));
  await page.getByRole('button', { name: 'Share my workout' }).click();
  expect((await download).suggestedFilename()).toBe('workout-done.jpg');
  const meals = page.getByRole('region', { name: "Today's meals" });
  const before = await meals.getByRole('listitem').allInnerTexts();
  await page.getByRole('link', { name: 'Show another menu' }).click();
  await expect(page).toHaveURL('/today?menu=1');
  await expect.poll(() => meals.getByRole('listitem').allInnerTexts()).not.toEqual(before);

  await page.getByRole('link', { name: 'Assistant' }).click();
  await page.getByRole('button', { name: 'Turn on the assistant' }).click();
  await expect(page.getByText('Sample mode')).toBeVisible();
  await page.getByRole('button', { name: 'How many calories in poha?' }).click();
  await expect(page.getByRole('log')).toContainText('Poha: 1 plate has about');
  await page.getByLabel('Your message').fill('I have chest pain');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByRole('log')).toContainText('call 112');
  await page.reload();
  await expect(page.getByRole('log')).toContainText('call 112');

  await page.getByRole('link', { name: 'Profile' }).click();
  await page.getByRole('button', { name: 'Edit your body' }).click();
  await page.getByLabel('Weight in kg').fill('10');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Must be at least 30 kg')).toBeVisible();
  await page.getByLabel('Weight in kg').fill('59.5');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Changes saved')).toBeVisible();
  await expect(page.getByText('59.5 kg')).toBeVisible();
});
