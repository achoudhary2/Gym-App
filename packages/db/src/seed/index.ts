import { addDays, localDate, toDbDate } from '@fitcore/shared';
import { createPrisma } from '../client';
import { hashPassword } from '../password';
import { members, membershipPlans, staff } from './demo';
import { dishes } from './dishes';
import { exercises } from './exercises';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Refusing to load demo data into production');
}

const prisma = createPrisma();
const gymId = 'seed-gym';
const today = localDate(new Date());

/** Fixed ids make the seed safe to run again: existing demo rows are left as they are. */
async function seed() {
  await prisma.gym.createMany({
    data: {
      id: gymId,
      name: 'FitCore Demo Gym',
      equipment: [...new Set(exercises.map((e) => e.equipment))],
    },
    skipDuplicates: true,
  });

  await prisma.user.createMany({
    data: [
      ...staff.map(({ key, ...user }) => ({
        ...user,
        id: `seed-${key}`,
        gymId,
        email: `${key}@example.com`,
      })),
      ...members.map((m, i) => ({
        id: `seed-user-${i + 1}`,
        gymId,
        name: m.name,
        phone: `+9100000001${String(i + 1).padStart(2, '0')}`,
        role: 'MEMBER' as const,
      })),
    ],
    skipDuplicates: true,
  });

  const password = process.env.SEED_STAFF_PASSWORD;
  if (password) {
    await prisma.user.updateMany({
      where: { id: { in: staff.map((s) => `seed-${s.key}`) }, passwordHash: null },
      data: { passwordHash: await hashPassword(password) },
    });
  } else {
    console.warn('SEED_STAFF_PASSWORD is not set: demo staff cannot sign in');
  }

  await prisma.memberProfile.createMany({
    data: members.map((m, i) => ({
      id: `seed-member-${i + 1}`,
      gymId,
      userId: `seed-user-${i + 1}`,
      dob: toDbDate(m.dob),
      sex: m.sex,
      heightCm: m.heightCm,
      startWeightKg: m.weightKg,
      goal: m.goal,
      activityLevel: m.activityLevel,
      experience: m.experience,
      dietType: m.dietType,
      allergies: m.allergies,
      medicalFlags: m.medicalFlags,
      injuries: m.injuries,
      trainingDays: m.trainingDays,
      preferredTime: i % 2 ? '18:30' : '07:00',
      foodBudget: m.foodBudget,
      assignedTrainerId: `seed-trainer-${(i % 2) + 1}`,
    })),
    skipDuplicates: true,
  });

  await prisma.consent.createMany({
    data: members.map((_, i) => ({
      id: `seed-consent-${i + 1}`,
      gymId,
      userId: `seed-user-${i + 1}`,
      type: 'WHATSAPP_UTILITY' as const,
      granted: i !== 9, // one refusal, to show that reminders are blocked
      grantedAt: i !== 9 ? new Date() : null,
      source: 'seed',
    })),
    skipDuplicates: true,
  });

  await prisma.membershipPlan.createMany({
    data: membershipPlans.map(({ key, ...plan }, sortOrder) => ({
      ...plan,
      id: `seed-plan-${key}`,
      gymId,
      sortOrder,
    })),
    skipDuplicates: true,
  });

  await prisma.subscription.createMany({
    data: members.map((m, i) => {
      const plan = membershipPlans.find((p) => p.key === m.plan);
      if (!plan) throw new Error(`Unknown plan ${m.plan}`);
      const endDate = addDays(today, m.endsInDays);
      return {
        id: `seed-subscription-${i + 1}`,
        gymId,
        memberId: `seed-member-${i + 1}`,
        planId: `seed-plan-${m.plan}`,
        startDate: toDbDate(addDays(endDate, -plan.durationDays)),
        endDate: toDbDate(endDate),
        status: m.status,
      };
    }),
    skipDuplicates: true,
  });

  await prisma.exercise.createMany({
    data: exercises.map((e) => ({ ...e, gymId })),
    skipDuplicates: true,
  });
  await prisma.foodItem.createMany({
    data: dishes.map((d) => ({ ...d, gymId })),
    skipDuplicates: true,
  });

  console.table({
    users: await prisma.user.count({ where: { gymId } }),
    members: await prisma.memberProfile.count({ where: { gymId } }),
    membershipPlans: await prisma.membershipPlan.count({ where: { gymId } }),
    subscriptions: await prisma.subscription.count({ where: { gymId } }),
    exercises: await prisma.exercise.count({ where: { gymId } }),
    dishes: await prisma.foodItem.count({ where: { gymId } }),
  });
}

try {
  await seed();
} finally {
  await prisma.$disconnect();
}
