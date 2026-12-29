import { createPrisma, hashPassword, verifyPassword } from '@fitcore/db';
import { addDays, localDate, toDbDate } from '@fitcore/shared';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  addTrainer,
  assignTrainer,
  countDemoPeople,
  planSchema,
  removeDemoPeople,
  removeTrainer,
  saveGym,
  saveOwnLogin,
  savePlan,
  trainerSchema,
} from './gym-settings';

const prisma = createPrisma();
const gymId = 'settings-gym'; // its own gym, so the demo people of seed-gym stay
const owner = { id: 'settings-owner', gymId, role: 'OWNER' };
const today = localDate(new Date());

const member = (id: string, phone: string) =>
  prisma.user.create({
    data: {
      id,
      gymId,
      phone,
      name: id,
      role: 'MEMBER',
      profile: {
        create: {
          id: `profile-${id}`,
          gymId,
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

beforeAll(async () => {
  const [row] = await prisma.$queryRaw<{ db: string }[]>`SELECT current_database() AS db`;
  if (row?.db !== 'fitcore_e2e') throw new Error('These tests only run on fitcore_e2e');
  await prisma.gym.create({ data: { id: gymId, name: 'Old name' } });
  await prisma.user.create({
    data: {
      id: owner.id,
      gymId,
      phone: '+917000077000',
      name: 'Owner',
      email: 'settings-owner@example.com',
      role: 'OWNER',
      passwordHash: await hashPassword('old-password'),
    },
  });
  await member('settings-real', '+917000077001');
});
afterAll(() => prisma.$disconnect());

it('renames the gym and saves plans', async () => {
  await saveGym(prisma, owner, { name: 'Iron House' });
  expect((await prisma.gym.findUniqueOrThrow({ where: { id: gymId } })).name).toBe('Iron House');
  const plan = {
    id: '',
    name: 'Monthly',
    priceInr: 999.5,
    durationDays: 30,
    includesPT: false,
    isActive: true,
  };
  expect(await savePlan(prisma, owner, plan)).toEqual({ done: 'Saved' });
  expect((await savePlan(prisma, owner, plan)).error).toMatch(/already in use/);
  // A plan of another gym cannot be changed.
  expect((await savePlan(prisma, owner, { ...plan, id: 'seed-plan-monthly' })).error).toBeDefined();
  expect(planSchema.safeParse({ ...plan, priceInr: '' }).success).toBe(false);
  expect(planSchema.safeParse({ ...plan, priceInr: '-5' }).success).toBe(false);
});

it('adds a trainer who can be given members, and removes them again', async () => {
  const input = trainerSchema.parse({
    name: 'Meera',
    email: ' Meera@Example.com ',
    phone: '70000 77002',
    password: 'a-long-password',
  });
  expect(input).toMatchObject({ email: 'meera@example.com', phone: '+917000077002' });
  expect(await addTrainer(prisma, owner, input)).toEqual({ done: 'Saved' });
  expect((await addTrainer(prisma, owner, input)).error).toMatch(/already in use/);
  const { id } = await prisma.user.findUniqueOrThrow({ where: { phone: '+917000077002' } });

  const trainerOf = async () =>
    (await prisma.memberProfile.findUniqueOrThrow({ where: { id: 'profile-settings-real' } }))
      .assignedTrainerId;
  await assignTrainer(prisma, owner, 'profile-settings-real', id);
  expect(await trainerOf()).toBe(id);
  const foreign = await assignTrainer(prisma, owner, 'profile-settings-real', 'seed-trainer-1');
  expect(foreign.error).toBeDefined();
  await removeTrainer(prisma, owner, id);
  expect(await trainerOf()).toBeNull();
  expect((await prisma.user.findUniqueOrThrow({ where: { id } })).status).toBe('DISABLED');
});

it('changes the login only with the current password', async () => {
  const data = { name: 'Adi', email: 'adi@example.com', password: 'new-password-1' };
  const wrong = await saveOwnLogin(prisma, owner, { ...data, current: 'nope' });
  expect(wrong.error).toMatch(/current password/);
  await saveOwnLogin(prisma, owner, { ...data, current: 'old-password' });
  const user = await prisma.user.findUniqueOrThrow({ where: { id: owner.id } });
  expect(user.email).toBe('adi@example.com');
  expect(await verifyPassword('new-password-1', user.passwordHash)).toBe(true);
});

it('removes demo people with their fees, and nobody else', async () => {
  const plan = await prisma.membershipPlan.findFirstOrThrow({ where: { gymId } });
  const demoTrainer = await prisma.user.create({
    data: { id: 'seed-trainer-x', gymId, phone: '+910000077009', name: 'T', role: 'TRAINER' },
  });
  await member('seed-user-x', '+910000077008');
  await prisma.memberProfile.update({
    where: { id: 'profile-settings-real' },
    data: { assignedTrainerId: demoTrainer.id },
  });
  for (const memberId of ['profile-seed-user-x', 'profile-settings-real']) {
    await prisma.subscription.create({
      data: {
        gymId,
        memberId,
        planId: plan.id,
        startDate: toDbDate(today),
        endDate: toDbDate(addDays(today, 30)),
        status: 'ACTIVE',
        invoices: {
          create: {
            gymId,
            number: memberId,
            amountInr: 1,
            dueDate: toDbDate(today),
            status: 'PAID',
            payments: {
              create: { gymId, provider: 'UPI_MANUAL', amountInr: 1, paidAt: new Date() },
            },
          },
        },
      },
    });
  }
  const others = await countDemoPeople(prisma, 'seed-gym');
  expect(await countDemoPeople(prisma, gymId)).toBe(2);
  expect(await removeDemoPeople(prisma, owner)).toEqual({ done: 'Saved' });
  expect(await countDemoPeople(prisma, gymId)).toBe(0);
  expect(await countDemoPeople(prisma, 'seed-gym')).toBe(others);
  expect(await prisma.payment.count({ where: { gymId } })).toBe(1);
  expect(await prisma.user.count({ where: { id: { in: ['settings-real', owner.id] } } })).toBe(2);
});
