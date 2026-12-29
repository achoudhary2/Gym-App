import type { ACTIVITY_LEVELS, GOALS, SEXES } from '@fitcore/shared';

export type Sex = (typeof SEXES)[number];
export type Goal = (typeof GOALS)[number];
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];

export interface TargetInput {
  sex: Sex;
  ageYears: number;
  heightCm: number;
  weightKg: number;
  goal: Goal;
  activityLevel: ActivityLevel;
}

export interface Targets {
  bmr: number;
  tdee: number;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterMl: number;
}

const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  SEDENTARY: 1.2,
  LIGHT: 1.375,
  MODERATE: 1.55,
  ACTIVE: 1.725,
  VERY_ACTIVE: 1.9,
};
const KCAL_FLOOR: Record<Sex, number> = { FEMALE: 1200, MALE: 1500 };
const MIN_FAT_G_PER_KG = 0.6;

const RULES: Record<Goal, { change: (tdee: number) => number; proteinPerKg: number; fat: number }> =
  {
    FAT_LOSS: { change: (t) => -Math.min(t * 0.175, 500), proteinPerKg: 2, fat: 0.25 },
    MUSCLE_GAIN: { change: (t) => Math.min(t * 0.1, 300), proteinPerKg: 1.8, fat: 0.25 },
    RECOMP: { change: (t) => -t * 0.075, proteinPerKg: 2, fat: 0.25 },
    ENDURANCE: { change: () => 0, proteinPerKg: 1.6, fat: 0.275 },
    GENERAL: { change: () => 0, proteinPerKg: 1.4, fat: 0.275 },
  };

/** Daily targets from the Mifflin-St Jeor formula. Under-18s never get a calorie deficit. */
export function calculateTargets(input: TargetInput): Targets {
  const { sex, ageYears, heightCm, weightKg, goal, activityLevel } = input;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * ageYears + (sex === 'MALE' ? 5 : -161);
  const tdee = bmr * ACTIVITY_FACTOR[activityLevel];
  const rule = RULES[goal];
  const change = ageYears < 18 ? Math.max(0, rule.change(tdee)) : rule.change(tdee);
  const kcal = Math.max(KCAL_FLOOR[sex], tdee + change);
  const proteinG = rule.proteinPerKg * weightKg;
  const fatG = Math.max((kcal * rule.fat) / 9, MIN_FAT_G_PER_KG * weightKg);
  const carbsG = Math.max(0, (kcal - proteinG * 4 - fatG * 9) / 4);
  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    kcal: Math.round(kcal),
    proteinG: Math.round(proteinG),
    carbsG: Math.round(carbsG),
    fatG: Math.round(fatG),
    waterMl: Math.round((weightKg * 35) / 50) * 50,
  };
}
