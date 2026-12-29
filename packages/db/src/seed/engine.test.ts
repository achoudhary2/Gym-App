import {
  calculateTargets,
  type LibraryDish,
  nextTrainingDay,
  planMeals,
  planWorkout,
} from '@fitcore/core';
import { ageOn } from '@fitcore/shared';
import { describe, expect, it } from 'vitest';
import { members } from './demo';
import { dishes } from './dishes';
import { exercises } from './exercises';

const library: LibraryDish[] = dishes.map((d) => ({ ...d, serving: d.typicalServing }));
const targetsFor = (m: (typeof members)[number]) =>
  calculateTargets({ ...m, ageYears: ageOn(m.dob, '2026-12-29') });
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;

describe.each(members)('$name ($dietType, $goal)', (m) => {
  const targets = targetsFor(m);
  it.each(['2026-12-29#0', '2026-12-30#0', '2026-12-30#1'])(
    'gets a safe, close menu for %s',
    (seed) => {
      const plan = planMeals({ ...m, cuisinePrefs: ['Punjabi'] }, targets, library, seed);
      expect(plan?.meals.map((x) => x.dishes.length > 0)).toEqual([true, true, true, true]);
      for (const { name } of plan!.meals.flatMap((x) => x.dishes)) {
        const dish = dishes.find((d) => d.name === name)!;
        expect(dish.dietTypes).toContain(m.dietType);
        expect(dish.allergens.filter((a) => m.allergies.includes(a))).toEqual([]);
      }
      expect(Math.abs(plan!.total.kcal - targets.kcal) / targets.kcal).toBeLessThan(0.05);
      // 2 g per kg is hard to reach on vegan and Jain food; the app shows the shortfall.
      const least = m.dietType === 'VEGAN' || m.dietType === 'JAIN' ? 0.6 : 0.85;
      expect(plan!.total.proteinG / targets.proteinG).toBeGreaterThan(least);
    },
  );

  it('trains only on chosen days and never on an injury', () => {
    for (const day of DAYS) {
      const workout = planWorkout(m, day, exercises);
      expect(workout !== null).toBe(m.trainingDays.includes(day));
      if (!workout) continue;
      expect(workout.exercises.length).toBeGreaterThanOrEqual(2);
      const names = workout.exercises.map((e) => e.name);
      expect(new Set(names).size).toBe(names.length);
      for (const e of workout.exercises) {
        expect(e.contraindications.filter((c) => m.injuries.includes(c))).toEqual([]);
        if (m.experience === 'BEGINNER') expect(e.level).toBe('BEGINNER');
      }
    }
  });
});

it('repeats a menu for the same seed and changes it for another', () => {
  const m = members[2]!;
  const names = (seed: string) =>
    planMeals({ ...m, cuisinePrefs: [] }, targetsFor(m), library, seed)!.meals.flatMap((x) =>
      x.dishes.map((d) => d.name),
    );
  expect(names('a')).toEqual(names('a'));
  expect(names('a')).not.toEqual(names('b'));
});

it('returns nothing rather than an unsafe menu', () => {
  const m = members[0]!;
  expect(planMeals({ ...m, cuisinePrefs: [] }, targetsFor(m), [], 'a')).toBeNull();
});

it('finds the next training day across the weekend', () => {
  expect(nextTrainingDay(['MON', 'WED'], 'WED')).toBe('MON');
  expect(nextTrainingDay(['MON'], 'MON')).toBe('MON');
  expect(nextTrainingDay([], 'MON')).toBeNull();
});
