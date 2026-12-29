import { expect, test } from '@playwright/test';
import { prisma, signInByPhone } from './helpers';

test('a new member signs up by phone and completes the profile', async ({ page }) => {
  const next = () => page.getByRole('button', { name: 'Next' }).click();
  const step = (name: string) => expect(page.getByRole('heading', { name })).toBeVisible();
  const choose = (group: string, option: string) =>
    page
      .getByRole('group', { name: group })
      .locator('label')
      .filter({ hasText: new RegExp(`^${option}`) })
      .click();

  await signInByPhone(page, '9000000003');
  await expect(page).toHaveURL('/onboarding');

  await step('About you');
  await next();
  await expect(page.getByText('Enter your name')).toBeVisible();
  await page.getByLabel('Full name').fill('Test Member');
  await page.getByLabel('Date of birth').fill('2010-06-05');
  await expect(page.getByLabel("Parent or guardian's name")).toBeVisible();
  await page.getByLabel('Date of birth').fill('1996-04-12');
  await expect(page.getByLabel("Parent or guardian's name")).toBeHidden();
  await choose('Sex', 'Female');
  await next();

  await step('Your body');
  await page.getByLabel('Height in cm').fill('162');
  await page.getByLabel('Weight in kg').fill('61.5');
  await next();

  await step('Goal and activity');
  await choose('Main goal', 'Lose fat$');
  await choose('Activity on a normal day', 'Lightly active');
  await choose('Gym experience', 'Beginner');
  await next();

  await step('Food and allergies');
  await choose('What you eat', 'Vegetarian$');
  await choose('Allergies', 'Peanut');
  await page.getByLabel('Food budget per day').fill('250');
  await next();

  await step('Health and injuries');
  await next();
  await expect(page.getByText('Answer yes or no').first()).toBeVisible();
  for (const question of await page.getByRole('group').all()) {
    const no = question.locator('label').filter({ hasText: /^No$/ });
    if (await no.count()) await no.click();
  }
  await choose('Do you have diabetes', 'Yes');
  await choose('Injuries or pain', 'Knee');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByLabel('Food budget per day')).toHaveValue('250');
  await next();
  await next();

  await step('Schedule and permissions');
  await choose('Training days', 'Mon');
  await choose('Training days', 'Thu');
  await page.getByLabel('Usual gym time').fill('07:00');
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByText('We need this to store your profile')).toBeVisible();
  await page.getByLabel('Store my health details').check();
  await page.getByLabel('Send me fee reminders').check();
  await page.getByRole('button', { name: 'Finish' }).click();

  await expect(page).toHaveURL('/today');
  await expect(page.getByRole('heading', { name: 'Hi Test' })).toBeVisible();
  await expect(page.getByText('Your plan needs a quick check first')).toBeVisible();
  await expect(page.getByText('Your target for the day')).toBeHidden();
  await page.goto('/onboarding');
  await expect(page).toHaveURL('/today');

  const user = await prisma.user.findUniqueOrThrow({
    where: { phone: '+919000000003' },
    include: { consents: true, profile: { include: { healthScreenings: true } } },
  });
  expect(user.profile).toMatchObject({
    goal: 'FAT_LOSS',
    startWeightKg: 61.5,
    allergies: ['peanut'],
    injuries: ['knee'],
    medicalFlags: ['diabetes'],
    trainingDays: ['MON', 'THU'],
  });
  expect(user.profile?.healthScreenings[0]?.needsDoctorClearance).toBe(true);
  expect(
    user.consents
      .filter((c) => c.granted)
      .map((c) => c.type)
      .sort(),
  ).toEqual(['HEALTH_DATA', 'WHATSAPP_UTILITY']);
});
