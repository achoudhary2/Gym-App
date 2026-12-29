import { calculateTargets, nextTrainingDay, planMeals, planWorkout } from '@fitcore/core';
import { getPrisma } from '@fitcore/db';
import { ADULT_AGE, ageOn, localDate, weekdayOf } from '@fitcore/shared';
import { cache } from 'react';
import { z } from 'zod';

const servingSchema = z.object({
  label: z.string(),
  grams: z.number(),
  kcal: z.number(),
  proteinG: z.number(),
  carbsG: z.number(),
  fatG: z.number(),
});

export const loadMember = cache((userId: string) =>
  getPrisma().memberProfile.findUnique({
    where: { userId },
    include: {
      user: { select: { name: true, phone: true } },
      gym: { select: { name: true, timezone: true } },
      healthScreenings: { orderBy: { createdAt: 'desc' }, take: 1 },
      bodyMetrics: { where: { weightKg: { not: null } }, orderBy: { date: 'desc' }, take: 1 },
    },
  }),
);
export type Member = NonNullable<Awaited<ReturnType<typeof loadMember>>>;

export const isoDay = (date: Date) => date.toISOString().slice(0, 10);
export const currentWeight = (m: Pick<Member, 'bodyMetrics' | 'startWeightKg'>) =>
  m.bodyMetrics[0]?.weightKg ?? m.startWeightKg;

/** Members with a health flag, and all under-18s, get no plan until staff have checked them. */
export function needsReview(
  m: {
    dob: Date;
    medicalFlags: string[];
    healthScreenings: { needsDoctorClearance: boolean; clearedAt: Date | null }[];
  },
  today: string,
): boolean {
  const screening = m.healthScreenings[0];
  const flagged = m.medicalFlags.length > 0 || screening?.needsDoctorClearance === true;
  const minor = ageOn(isoDay(m.dob), today) < ADULT_AGE;
  return (flagged || minor) && !screening?.clearedAt;
}

export const loadLibrary = cache(async (gymId: string) => {
  const prisma = getPrisma();
  const [exercises, foods] = await Promise.all([
    prisma.exercise.findMany({ where: { gymId } }),
    prisma.foodItem.findMany({ where: { gymId } }),
  ]);
  return {
    exercises,
    dishes: foods.map((f) => ({ ...f, serving: servingSchema.parse(f.typicalServing) })),
  };
});

/** Today's targets, workout and menu. Menu 0 is the default; higher numbers are alternatives. */
export async function planDay(m: Member, menu = 0) {
  const date = localDate(new Date(), m.gym.timezone);
  const day = weekdayOf(date);
  if (needsReview(m, date)) return { date, day, plan: null };

  const { exercises, dishes } = await loadLibrary(m.gymId);
  const targets = calculateTargets({
    ...m,
    weightKg: currentWeight(m),
    ageYears: ageOn(isoDay(m.dob), date),
  });
  return {
    date,
    day,
    plan: {
      targets,
      workout: planWorkout(m, day, exercises),
      nextDay: nextTrainingDay(m.trainingDays, day),
      menu: planMeals(m, targets, dishes, `${m.id}:${date}:${menu}`),
    },
  };
}
export type DayPlan = NonNullable<Awaited<ReturnType<typeof planDay>>['plan']>;
