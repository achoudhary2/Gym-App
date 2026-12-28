'use client';

import {
  ALLERGENS,
  CUISINES,
  INJURIES,
  isMinor,
  type OnboardingStep,
  onboardingSteps,
  PARQ_KEYS,
  PARQ_QUESTIONS,
  type ParqKey,
  WEEKDAYS,
} from '@fitcore/shared';
import { useEffect, useRef, useState, useTransition } from 'react';
import { completeOnboarding } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Checkbox, CheckboxGroup, RadioGroup } from '@/components/ui/choice';
import { Field, FieldError } from '@/components/ui/field';

const STEPS: { key: OnboardingStep; title: string }[] = [
  { key: 'basics', title: 'About you' },
  { key: 'body', title: 'Your body' },
  { key: 'goal', title: 'Goal and activity' },
  { key: 'diet', title: 'Food and allergies' },
  { key: 'medical', title: 'Health and injuries' },
  { key: 'schedule', title: 'Schedule and permissions' },
];

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace('_', ' ');
const plain = <T extends string>(values: readonly T[]) =>
  values.map((value) => ({ value, label: capital(value) }));

const YES_NO = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
] as const;
const DAY_NAMES = {
  MON: 'Mon',
  TUE: 'Tue',
  WED: 'Wed',
  THU: 'Thu',
  FRI: 'Fri',
  SAT: 'Sat',
  SUN: 'Sun',
};

const empty = {
  name: '',
  dob: '',
  sex: undefined as 'MALE' | 'FEMALE' | undefined,
  guardianName: '',
  guardianPhone: '',
  guardianConsent: false,
  heightCm: '',
  weightKg: '',
  goal: undefined as string | undefined,
  activityLevel: undefined as string | undefined,
  experience: undefined as string | undefined,
  dietType: undefined as string | undefined,
  allergies: [] as (typeof ALLERGENS)[number][],
  cuisinePrefs: [] as (typeof CUISINES)[number][],
  foodBudget: '',
  parq: {} as Partial<Record<ParqKey, boolean>>,
  injuries: [] as (typeof INJURIES)[number][],
  trainingDays: [] as (typeof WEEKDAYS)[number][],
  preferredTime: '',
  HEALTH_DATA: false,
  AI_COACH: false,
  WHATSAPP_UTILITY: false,
  WHATSAPP_MARKETING: false,
};
type Answers = typeof empty;

const number = (s: string) => (s.trim() === '' ? undefined : Number(s));

/** Arranges the flat form state into the shape the shared schemas validate. */
function toInput(a: Answers) {
  return {
    basics: {
      name: a.name,
      dob: a.dob,
      sex: a.sex,
      guardianName: a.guardianName,
      guardianPhone: a.guardianPhone,
      guardianConsent: a.guardianConsent,
    },
    body: { heightCm: number(a.heightCm), weightKg: number(a.weightKg) },
    goal: { goal: a.goal, activityLevel: a.activityLevel, experience: a.experience },
    diet: {
      dietType: a.dietType,
      allergies: a.allergies,
      cuisinePrefs: a.cuisinePrefs,
      foodBudget: number(a.foodBudget),
    },
    medical: { parq: a.parq, injuries: a.injuries },
    schedule: {
      trainingDays: a.trainingDays,
      preferredTime: a.preferredTime,
      consents: {
        HEALTH_DATA: a.HEALTH_DATA,
        AI_COACH: a.AI_COACH,
        WHATSAPP_UTILITY: a.WHATSAPP_UTILITY,
        WHATSAPP_MARKETING: a.WHATSAPP_MARKETING,
      },
    },
  };
}

export function Wizard() {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState('');
  const [saving, startSaving] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const step = STEPS[index] ?? STEPS[0]!;

  // Move focus to each new step's title, so keyboard and screen-reader users start at the top.
  const shown = useRef(0);
  useEffect(() => {
    if (shown.current !== index) heading.current?.focus();
    shown.current = index;
  }, [index]);
  useEffect(() => {
    if (Object.keys(errors).length === 0) return;
    const alert = form.current?.querySelector('[role=alert]');
    const box = alert?.closest('fieldset, div');
    box?.querySelector<HTMLElement>('input')?.focus();
  }, [errors]);

  const set = <K extends keyof Answers>(key: K, value: Answers[K]) =>
    setAnswers((current) => ({ ...current, [key]: value }));
  const text = (
    key:
      | 'name'
      | 'dob'
      | 'guardianName'
      | 'guardianPhone'
      | 'heightCm'
      | 'weightKg'
      | 'foodBudget'
      | 'preferredTime',
  ) => ({
    id: key,
    value: answers[key],
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
    error: errors[key],
  });
  const choice = (key: 'goal' | 'activityLevel' | 'experience' | 'dietType') => ({
    value: answers[key],
    onChange: (value: string) => set(key, value),
    error: errors[key],
  });

  function next() {
    const input = toInput(answers);
    const result = onboardingSteps[step.key].safeParse(input[step.key]);
    if (!result.success) {
      const found: Record<string, string> = {};
      for (const issue of result.error.issues) found[issue.path.join('.')] ??= issue.message;
      setErrors(found);
      return;
    }
    setErrors({});
    setSaveError('');
    if (index < STEPS.length - 1) {
      setIndex(index + 1);
      window.scrollTo(0, 0);
      return;
    }
    startSaving(async () => {
      const failed = await completeOnboarding(input);
      if (failed?.error) setSaveError(failed.error);
    });
  }

  return (
    <main className="mx-auto max-w-lg px-6 py-10">
      <p className="text-sm text-muted-foreground">
        Step {index + 1} of {STEPS.length}
      </p>
      <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none"
          style={{ width: `${((index + 1) / STEPS.length) * 100}%` }}
        />
      </div>
      <h1
        ref={heading}
        tabIndex={-1}
        className="mt-6 text-3xl font-semibold tracking-tight outline-none"
      >
        {step.title}
      </h1>
      <form
        ref={form}
        noValidate
        className="mt-8 flex flex-col gap-8"
        onSubmit={(e) => {
          e.preventDefault();
          next();
        }}
      >
        {step.key === 'basics' && (
          <>
            <Field label="Full name" autoComplete="name" {...text('name')} />
            <Field label="Date of birth" type="date" autoComplete="bday" {...text('dob')} />
            <RadioGroup
              legend="Sex"
              hint="Used in the calorie formula."
              options={plain(['MALE', 'FEMALE'] as const).map((o) => ({
                ...o,
                label: o.value === 'MALE' ? 'Male' : 'Female',
              }))}
              value={answers.sex}
              onChange={(v) => set('sex', v)}
              error={errors.sex}
            />
            {/^[12]\d{3}-/.test(answers.dob) && isMinor(answers.dob) && (
              <>
                <p className="rounded-md border p-4">
                  You are under 18, so a parent or guardian needs to agree. Ask them to fill in this
                  part.
                </p>
                <Field label="Parent or guardian's name" {...text('guardianName')} />
                <Field
                  label="Parent or guardian's mobile number"
                  type="tel"
                  {...text('guardianPhone')}
                />
                <Checkbox
                  label="I am the parent or guardian. I agree to this member joining and to the gym storing their health details."
                  checked={answers.guardianConsent}
                  onChange={(v) => set('guardianConsent', v)}
                  error={errors.guardianConsent}
                />
              </>
            )}
          </>
        )}
        {step.key === 'body' && (
          <>
            <Field
              label="Height in cm"
              type="number"
              inputMode="decimal"
              step="any"
              {...text('heightCm')}
            />
            <Field
              label="Weight in kg"
              type="number"
              inputMode="decimal"
              step="any"
              {...text('weightKg')}
            />
          </>
        )}
        {step.key === 'goal' && (
          <>
            <RadioGroup
              legend="Main goal"
              options={[
                { value: 'FAT_LOSS', label: 'Lose fat' },
                { value: 'MUSCLE_GAIN', label: 'Build muscle' },
                { value: 'RECOMP', label: 'Lose fat and build muscle' },
                { value: 'ENDURANCE', label: 'Improve endurance' },
                { value: 'GENERAL', label: 'Stay fit' },
              ]}
              {...choice('goal')}
            />
            <RadioGroup
              legend="Activity on a normal day"
              options={[
                { value: 'SEDENTARY', label: 'Mostly sitting', detail: 'Desk job, little walking' },
                {
                  value: 'LIGHT',
                  label: 'Lightly active',
                  detail: 'Some walking or light exercise',
                },
                {
                  value: 'MODERATE',
                  label: 'Moderately active',
                  detail: 'Exercise 3 to 5 days a week',
                },
                { value: 'ACTIVE', label: 'Very active', detail: 'Hard exercise most days' },
                {
                  value: 'VERY_ACTIVE',
                  label: 'Extremely active',
                  detail: 'Physical job plus training',
                },
              ]}
              {...choice('activityLevel')}
            />
            <RadioGroup
              legend="Gym experience"
              options={[
                { value: 'BEGINNER', label: 'Beginner', detail: 'Less than 6 months' },
                { value: 'INTERMEDIATE', label: 'Intermediate', detail: '6 months to 2 years' },
                { value: 'ADVANCED', label: 'Advanced', detail: 'More than 2 years' },
              ]}
              {...choice('experience')}
            />
          </>
        )}
        {step.key === 'diet' && (
          <>
            <RadioGroup
              legend="What you eat"
              options={[
                { value: 'VEG', label: 'Vegetarian' },
                { value: 'EGG', label: 'Vegetarian plus eggs' },
                { value: 'NON_VEG', label: 'Non-vegetarian' },
                { value: 'VEGAN', label: 'Vegan' },
                { value: 'JAIN', label: 'Jain' },
              ]}
              {...choice('dietType')}
            />
            <CheckboxGroup
              legend="Allergies"
              hint="Choose any that apply, or leave blank."
              options={plain(ALLERGENS)}
              value={answers.allergies}
              onChange={(v) => set('allergies', v)}
              error={errors.allergies}
            />
            <CheckboxGroup
              legend="Favourite food styles"
              hint="Optional."
              options={plain(CUISINES)}
              value={answers.cuisinePrefs}
              onChange={(v) => set('cuisinePrefs', v)}
              error={errors.cuisinePrefs}
            />
            <Field
              label="Food budget per day, in rupees"
              type="number"
              inputMode="numeric"
              {...text('foodBudget')}
            />
          </>
        )}
        {step.key === 'medical' && (
          <>
            <p className="text-muted-foreground">
              If you answer yes to any of these, a trainer will check your plan first.
            </p>
            {PARQ_KEYS.map((key) => {
              const value = answers.parq[key];
              return (
                <RadioGroup
                  key={key}
                  legend={PARQ_QUESTIONS[key]}
                  options={YES_NO}
                  value={value === undefined ? undefined : value ? 'yes' : 'no'}
                  onChange={(v) => set('parq', { ...answers.parq, [key]: v === 'yes' })}
                  error={errors[`parq.${key}`]}
                />
              );
            })}
            <CheckboxGroup
              legend="Injuries or pain"
              hint="We leave out exercises that could make these worse."
              options={plain(INJURIES)}
              value={answers.injuries}
              onChange={(v) => set('injuries', v)}
              error={errors.injuries}
            />
          </>
        )}
        {step.key === 'schedule' && (
          <>
            <CheckboxGroup
              legend="Training days"
              hint="Choose 2 to 6."
              options={WEEKDAYS.map((value) => ({ value, label: DAY_NAMES[value] }))}
              value={answers.trainingDays}
              onChange={(v) => set('trainingDays', v)}
              error={errors.trainingDays}
            />
            <Field label="Usual gym time" type="time" {...text('preferredTime')} />
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-2 font-medium">Your permissions</legend>
              <Checkbox
                label="Store my health details to build my plan (required)"
                checked={answers.HEALTH_DATA}
                onChange={(v) => set('HEALTH_DATA', v)}
                error={errors['consents.HEALTH_DATA']}
              />
              <Checkbox
                label="Use the AI coach. My first name, goal and numbers are sent to an AI service."
                checked={answers.AI_COACH}
                onChange={(v) => set('AI_COACH', v)}
              />
              <Checkbox
                label="Send my plans, fee reminders and receipts on WhatsApp"
                checked={answers.WHATSAPP_UTILITY}
                onChange={(v) => set('WHATSAPP_UTILITY', v)}
              />
              <Checkbox
                label="Send me offers on WhatsApp"
                checked={answers.WHATSAPP_MARKETING}
                onChange={(v) => set('WHATSAPP_MARKETING', v)}
              />
            </fieldset>
            <p className="text-sm text-muted-foreground">
              FitCore gives general fitness guidance, not medical advice.
            </p>
          </>
        )}
        <FieldError>{saveError}</FieldError>
        <div className="flex gap-3">
          {index > 0 && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={saving}
              onClick={() => {
                setErrors({});
                setIndex(index - 1);
              }}
            >
              Back
            </Button>
          )}
          <Button size="lg" className="flex-1" disabled={saving}>
            {index < STEPS.length - 1 ? 'Next' : saving ? 'Saving profile' : 'Finish'}
          </Button>
        </div>
      </form>
    </main>
  );
}
