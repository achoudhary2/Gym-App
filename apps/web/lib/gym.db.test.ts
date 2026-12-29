import { createPrisma } from '@fitcore/db';
import { addDays, localDate, toDbDate } from '@fitcore/shared';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { clearHealth, listMembers, recordPayment, startPlan } from './fees';
import { isoDay } from './member';
import { saveSection } from './save-section';

const prisma = createPrisma();
const gymId = 'seed-gym';
const owner = { id: 'seed-owner', gymId, role: 'OWNER' };
const trainer = { id: 'seed-trainer-1', gymId, role: 'TRAINER' };
const today = localDate(new Date());

beforeAll(async () => {
  const [row] = await prisma.$queryRaw<{ db: string }[]>`SELECT current_database() AS db`;
  if (row?.db !== 'fitcore_e2e') throw new Error('These tests only run on fitcore_e2e');
});
afterAll(() => prisma.$disconnect());

it('shows trainers only their own members', async () => {
  const all = (await listMembers(prisma, owner)).members;
  const mine = (await listMembers(prisma, trainer)).members;
  expect(all.length).toBeGreaterThanOrEqual(10);
  expect(mine.map((m) => m.id).sort()).toEqual(
    ['1', '3', '5', '7', '9'].map((n) => `seed-member-${n}`),
  );
});

it('counts a fee once when the button is pressed twice', async () => {
  const id = 'seed-subscription-8'; // overdue
  const { endDate } = await prisma.subscription.findUniqueOrThrow({ where: { id } });
  const before = isoDay(endDate);
  const results = await Promise.all([1, 2].map(() => recordPayment(prisma, owner, id, before)));
  expect(results.sort()).toEqual([false, true]);
  const after = await prisma.subscription.findUniqueOrThrow({
    where: { id },
    include: { invoices: { include: { payments: true } } },
  });
  expect(isoDay(after.endDate)).toBe(addDays(today, 30));
  expect(after.invoices).toHaveLength(1);
  expect(after.invoices[0]?.payments).toHaveLength(1);
});

it('refuses fees of another gym', async () => {
  const other = { ...owner, gymId: 'other-gym' };
  expect(await recordPayment(prisma, other, 'seed-subscription-1', today)).toBe(false);
});

it('starts one plan per member, with the first fee due today', async () => {
  const user = await prisma.user.create({
    data: { gymId, phone: '+917000099001', name: 'New', role: 'MEMBER' },
  });
  const profile = await prisma.memberProfile.create({
    data: {
      gymId,
      userId: user.id,
      dob: toDbDate('1996-04-12'),
      sex: 'MALE',
      heightCm: 170,
      startWeightKg: 70,
      goal: 'GENERAL',
      activityLevel: 'LIGHT',
      experience: 'BEGINNER',
      dietType: 'VEG',
    },
  });
  const start = () => startPlan(prisma, owner, profile.id, 'seed-plan-monthly');
  expect((await Promise.all([start(), start()])).sort()).toEqual([false, true]);
  const row = (await listMembers(prisma, owner)).members.find((m) => m.id === profile.id);
  expect(row?.fee).toMatchObject({ status: 'DUE_SOON', daysLeft: 0 });
});

it('releases a plan after a health check, and holds it again when answers change', async () => {
  const onHold = async () =>
    (await listMembers(prisma, owner)).members.find((m) => m.id === 'seed-member-5')?.needsReview;
  expect(await onHold()).toBe(true);
  expect(await clearHealth(prisma, { ...trainer, id: 'seed-trainer-2' }, 'seed-member-5')).toBe(
    false,
  );
  expect(await clearHealth(prisma, trainer, 'seed-member-5')).toBe(true);
  expect(await onHold()).toBe(false);

  const parq = {
    heart_condition: true,
    chest_pain: false,
    dizziness: false,
    pregnancy: false,
    recent_surgery: false,
    diabetes: true,
    high_bp: true,
  };
  const user = { id: 'seed-user-5', gymId };
  await saveSection(prisma, user, { step: 'medical', data: { parq, injuries: ['knee'] } });
  expect(await onHold()).toBe(true);
});

it('saves weight by day and records only consents that changed', async () => {
  const user = { id: 'seed-user-3', gymId };
  for (const weightKg of [65, 66]) {
    await saveSection(prisma, user, { step: 'body', data: { heightCm: 181, weightKg } });
  }
  const metrics = await prisma.bodyMetric.findMany({ where: { memberId: 'seed-member-3' } });
  expect(metrics.map((x) => x.weightKg)).toEqual([66]);

  const consents = {
    HEALTH_DATA: true,
    AI_COACH: false,
    WHATSAPP_UTILITY: true,
    WHATSAPP_MARKETING: false,
  } as const;
  const save = (change = {}) =>
    saveSection(prisma, user, {
      step: 'schedule',
      data: {
        trainingDays: ['MON', 'TUE'],
        preferredTime: '07:00',
        consents: { ...consents, ...change },
      },
    });
  await save();
  const count = () => prisma.consent.count({ where: { userId: user.id } });
  const before = await count();
  await save();
  expect(await count()).toBe(before);
  await save({ WHATSAPP_UTILITY: false });
  expect(await count()).toBe(before + 1);
});
