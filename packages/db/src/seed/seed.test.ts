import { describe, expect, it } from 'vitest';
import { members, membershipPlans, staff } from './demo';
import { ALLERGENS, dishes } from './dishes';
import { exercises, INJURY_KEYS } from './exercises';
import { ingredients } from './ingredients';
import { recipes } from './recipes';

const unique = (names: string[]) => new Set(names.map((n) => n.toLowerCase())).size;

describe('dishes', () => {
  it('has 200 dishes with unique names', () => {
    expect(dishes).toHaveLength(200);
    expect(unique(dishes.map((d) => d.name))).toBe(200);
  });

  it('has physically possible nutrition', () => {
    for (const d of dishes) {
      const macros = d.proteinPer100g + d.carbsPer100g + d.fatPer100g;
      expect(macros, d.name).toBeGreaterThan(0);
      expect(macros, d.name).toBeLessThanOrEqual(100);
      expect(d.typicalServing.kcal, d.name).toBeLessThan(800);
    }
  });

  it('never labels animal products as fit for a stricter diet', () => {
    for (const d of dishes) {
      const has = (...names: string[]) => names.some((n) => d.allergens.includes(n));
      if (d.dietTypes.includes('VEGAN'))
        expect(has('milk', 'egg', 'fish', 'shellfish'), d.name).toBe(false);
      if (d.dietTypes.includes('VEG')) expect(has('egg', 'fish', 'shellfish'), d.name).toBe(false);
      if (d.dietTypes.includes('JAIN')) {
        expect(d.dietTypes, d.name).toContain('VEG');
        expect(d.name).not.toMatch(/onion|garlic|potato|aloo|carrot|kanda/i);
      }
    }
  });

  it('has diet and allergen labels that match the ingredients', () => {
    expect([...recipes.keys()].sort()).toEqual(dishes.map((d) => d.name).sort());
    const strictest = { P: 'VEGAN', M: 'VEG', E: 'EGG', N: 'NON_VEG' } as const;
    for (const d of dishes) {
      const foods = recipes.get(d.name)!.map((r) => ingredients.get(r.ingredient)!);
      for (const code of foods.flatMap((f) => f.allergens)) {
        expect(d.allergens, d.name).toContain(ALLERGENS[code]);
      }
      const kind = (['N', 'E', 'M', 'P'] as const).find((k) => foods.some((f) => f.kind === k))!;
      expect(d.dietTypes[0], d.name).toBe(strictest[kind]);
      if (d.dietTypes.includes('JAIN'))
        expect(
          foods.every((f) => f.jain),
          d.name,
        ).toBe(true);
    }
  });

  it('has ingredient energy that agrees with its protein, carbs and fat', () => {
    for (const [code, f] of ingredients) {
      const fromMacros = 4 * f.proteinG + 4 * f.carbsG + 9 * f.fatG;
      // Fibre adds energy too, up to about 50 kcal per 100 g in whole pulses.
      expect(f.kcal, code).toBeGreaterThan(fromMacros * 0.85 - 5);
      expect(f.kcal, code).toBeLessThan(fromMacros * 1.1 + 50);
    }
  });

  it('gives every diet enough choice in every meal slot', () => {
    for (const diet of ['VEG', 'EGG', 'NON_VEG', 'VEGAN', 'JAIN'] as const) {
      for (const slot of ['BREAKFAST', 'LUNCH', 'SNACK', 'DINNER'] as const) {
        const n = dishes.filter(
          (d) => d.dietTypes.includes(diet) && d.mealSlots.includes(slot),
        ).length;
        expect(n, `${diet} ${slot}`).toBeGreaterThanOrEqual(8);
      }
    }
  });
});

describe('exercises', () => {
  it('has 60 unique exercises with cues, mistakes and known injury keys', () => {
    expect(exercises).toHaveLength(60);
    expect(unique(exercises.map((e) => e.name))).toBe(60);
    for (const e of exercises) {
      expect(e.formCues.length, e.name).toBeGreaterThanOrEqual(3);
      expect(e.commonMistakes.length, e.name).toBeGreaterThanOrEqual(2);
      for (const c of e.contraindications) expect(INJURY_KEYS, e.name).toContain(c);
    }
  });

  it('leaves a beginner option in every muscle group', () => {
    const groups = new Set(exercises.map((e) => e.muscleGroup));
    expect(groups.size).toBe(11);
    for (const g of groups) {
      expect(
        exercises.some((e) => e.muscleGroup === g && e.level === 'BEGINNER'),
        g,
      ).toBe(true);
    }
  });
});

it('has the demo people and plans the phase asks for', () => {
  expect(staff.map((s) => s.role)).toEqual(['OWNER', 'TRAINER', 'TRAINER']);
  expect(members).toHaveLength(10);
  expect(membershipPlans).toHaveLength(4);
  for (const m of members) for (const i of m.injuries) expect(INJURY_KEYS).toContain(i);
});
