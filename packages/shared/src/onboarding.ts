import { z } from 'zod';
import { localDate } from './dates';
import { normalizeIndianMobile } from './phone';

export const MIN_AGE = 13;
export const ADULT_AGE = 18;

export const SEXES = ['MALE', 'FEMALE'] as const;
export const GOALS = ['FAT_LOSS', 'MUSCLE_GAIN', 'RECOMP', 'ENDURANCE', 'GENERAL'] as const;
export const ACTIVITY_LEVELS = ['SEDENTARY', 'LIGHT', 'MODERATE', 'ACTIVE', 'VERY_ACTIVE'] as const;
export const EXPERIENCE_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const;
export const DIET_TYPES = ['VEG', 'EGG', 'NON_VEG', 'VEGAN', 'JAIN'] as const;
export const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;
/** Same keys as the allergens on the dish library. */
export const ALLERGENS = [
  'milk',
  'gluten',
  'tree nuts',
  'peanut',
  'soy',
  'egg',
  'fish',
  'shellfish',
  'sesame',
] as const;
export const CUISINES = [
  'North Indian',
  'South Indian',
  'Punjabi',
  'Gujarati',
  'Maharashtrian',
  'Bengali',
  'Kerala',
  'Tamil',
  'Hyderabadi',
  'Continental',
] as const;
/** Same keys as the contraindications on the exercise library. */
export const INJURIES = [
  'knee',
  'lower_back',
  'shoulder',
  'elbow',
  'wrist',
  'neck',
  'hip',
  'ankle',
] as const;

/** Any "yes" needs doctor clearance and trainer approval of plans. */
export const PARQ_QUESTIONS = {
  heart_condition: 'Has a doctor ever said you have a heart condition?',
  chest_pain: 'Do you get chest pain, at rest or during activity?',
  dizziness: 'Do you lose balance from dizziness, or have you fainted recently?',
  pregnancy: 'Are you pregnant, or have you given birth in the last 6 months?',
  recent_surgery: 'Have you had surgery in the last 6 months?',
  diabetes: 'Do you have diabetes?',
  high_bp: 'Do you have high blood pressure, or take medicine for it?',
} as const;
export type ParqKey = keyof typeof PARQ_QUESTIONS;
export const PARQ_KEYS = Object.keys(PARQ_QUESTIONS) as ParqKey[];

/** Age in whole years on a calendar date (YYYY-MM-DD). */
export function ageOn(dob: string, date: string): number {
  const years = Number(date.slice(0, 4)) - Number(dob.slice(0, 4));
  return date.slice(5) < dob.slice(5) ? years - 1 : years;
}

export const isMinor = (dob: string, today: string = localDate(new Date())) =>
  ageOn(dob, today) < ADULT_AGE;

const pick = <const T extends readonly [string, ...string[]]>(values: T) =>
  z.enum(values, { error: 'Choose one option' });
const amount = (min: number, max: number, unit: string) =>
  z
    .number({ error: `Enter a number from ${min} to ${max}` })
    .min(min, `Must be at least ${min} ${unit}`)
    .max(max, `Must be at most ${max} ${unit}`);
const many = <const T extends readonly [string, ...string[]]>(values: T) =>
  z.array(z.enum(values)).transform((list) => [...new Set(list)]);

const basics = z
  .object({
    name: z.string().trim().min(2, 'Enter your name').max(80),
    dob: z.iso.date({ error: 'Enter your date of birth' }),
    sex: pick(SEXES),
    guardianName: z.string().trim().max(80).optional(),
    guardianPhone: z.string().optional(),
    guardianConsent: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (!z.iso.date().safeParse(v.dob).success) return; // already reported
    const age = ageOn(v.dob, localDate(new Date()));
    const fail = (path: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message });
    if (age < MIN_AGE || age > 100) {
      fail('dob', `You must be between ${MIN_AGE} and 100 years old`);
    } else if (age < ADULT_AGE) {
      if (!v.guardianName || v.guardianName.length < 2) {
        fail('guardianName', "Enter your parent or guardian's name");
      }
      if (!normalizeIndianMobile(v.guardianPhone ?? '')) {
        fail('guardianPhone', "Enter your parent or guardian's 10-digit mobile number");
      }
      if (!v.guardianConsent) {
        fail('guardianConsent', 'A parent or guardian must agree before you can join');
      }
    }
  });

const body = z.object({
  heightCm: amount(120, 230, 'cm'),
  weightKg: amount(30, 250, 'kg'),
});

const goal = z.object({
  goal: pick(GOALS),
  activityLevel: pick(ACTIVITY_LEVELS),
  experience: pick(EXPERIENCE_LEVELS),
});

const diet = z.object({
  dietType: pick(DIET_TYPES),
  allergies: many(ALLERGENS),
  cuisinePrefs: many(CUISINES),
  foodBudget: amount(50, 5000, 'rupees').int('Enter whole rupees'),
});

const answer = z.boolean({ error: 'Answer yes or no' });
const medical = z.object({
  parq: z.object({
    heart_condition: answer,
    chest_pain: answer,
    dizziness: answer,
    pregnancy: answer,
    recent_surgery: answer,
    diabetes: answer,
    high_bp: answer,
  } satisfies Record<ParqKey, typeof answer>),
  injuries: many(INJURIES),
});

const schedule = z.object({
  trainingDays: many(WEEKDAYS).refine((d) => d.length >= 2 && d.length <= 6, {
    message: 'Choose 2 to 6 days, so you get at least one rest day',
  }),
  preferredTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Choose a time'),
  consents: z.object({
    HEALTH_DATA: z.literal(true, {
      error: 'We need this to store your profile and build your plan',
    }),
    AI_COACH: z.boolean(),
    WHATSAPP_UTILITY: z.boolean(),
    WHATSAPP_MARKETING: z.boolean(),
  }),
});

/** Wizard steps in order. The server validates the same schemas again. */
export const onboardingSteps = { basics, body, goal, diet, medical, schedule };
export const onboardingSchema = z.object(onboardingSteps);
export type OnboardingInput = z.input<typeof onboardingSchema>;
export type OnboardingData = z.output<typeof onboardingSchema>;
export type OnboardingStep = keyof typeof onboardingSteps;

export const parqFlags = (parq: OnboardingData['medical']['parq']): ParqKey[] =>
  PARQ_KEYS.filter((key) => parq[key]);
