import type { DIET_TYPES } from '@fitcore/shared';
import type { Targets } from './targets';

export type DietType = (typeof DIET_TYPES)[number];
export type MealSlot = 'BREAKFAST' | 'LUNCH' | 'SNACK' | 'DINNER';
export const MEAL_SLOTS: MealSlot[] = ['BREAKFAST', 'LUNCH', 'SNACK', 'DINNER'];

export interface Nutrition {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}
export interface LibraryDish {
  name: string;
  serving: Nutrition & { label: string; grams: number };
  dietTypes: DietType[];
  mealSlots: MealSlot[];
  allergens: string[];
  cuisine: string;
}
export interface PlannedDish {
  name: string;
  servingLabel: string;
  portions: number;
  nutrition: Nutrition;
}
export interface MealPlan {
  meals: { slot: MealSlot; dishes: PlannedDish[]; kcal: number }[];
  total: Nutrition;
}
export interface MealInput {
  dietType: DietType;
  allergies: string[];
  cuisinePrefs: string[];
}

const SHARE: Record<MealSlot, number> = { BREAKFAST: 0.25, LUNCH: 0.33, SNACK: 0.12, DINNER: 0.3 };
const TRIES = 80;
const MIN_PORTION = 0.5;
const MAX_PORTION = 3;
/** Protein share of calories from which a dish counts as a protein source. */
const MIN_STRONG = 0.17;

/** Small seeded generator, so one date always gives one menu. */
function random(seed: string) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Item {
  slot: MealSlot;
  dish: LibraryDish;
  portions: number;
}

const proteinShare = (d: LibraryDish) => (d.serving.proteinG * 4) / d.serving.kcal;
const isStaple = (d: LibraryDish) =>
  proteinShare(d) < MIN_STRONG && (d.serving.carbsG * 4) / d.serving.kcal > 0.6;

function sum(items: Item[]): Nutrition {
  const total = { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 };
  for (const { dish, portions } of items) {
    total.kcal += dish.serving.kcal * portions;
    total.proteinG += dish.serving.proteinG * portions;
    total.carbsG += dish.serving.carbsG * portions;
    total.fatG += dish.serving.fatG * portions;
  }
  return total;
}

/** Lower is better: distance from calories and protein, then an even spread over the day. */
function score(items: Item[], targets: Targets) {
  const total = sum(items);
  const kcalOff = Math.abs(total.kcal - targets.kcal) / targets.kcal;
  const proteinOff = (total.proteinG - targets.proteinG) / targets.proteinG;
  const spread = MEAL_SLOTS.reduce((off, slot) => {
    const kcal = sum(items.filter((i) => i.slot === slot)).kcal;
    return off + Math.abs(kcal / targets.kcal - SHARE[slot]);
  }, 0);
  return kcalOff * 3 + (proteinOff < 0 ? -proteinOff * 2 : proteinOff * 0.5) + spread * 0.3;
}

function improve(items: Item[], targets: Targets) {
  let best = score(items, targets);
  for (let changed = true; changed;) {
    changed = false;
    for (const item of items) {
      for (const step of [0.5, -0.5]) {
        const before = item.portions;
        const after = before + step;
        if (after < MIN_PORTION || after > MAX_PORTION) continue;
        item.portions = after;
        const next = score(items, targets);
        if (next < best - 1e-9) {
          best = next;
          changed = true;
        } else {
          item.portions = before;
        }
      }
    }
  }
  return best;
}

/** Picks dishes that respect diet and allergies, then sizes portions to fit the targets. */
export function planMeals(
  input: MealInput,
  targets: Targets,
  library: LibraryDish[],
  seed: string,
): MealPlan | null {
  const allowed = library.filter(
    (d) =>
      d.dietTypes.includes(input.dietType) && !d.allergens.some((a) => input.allergies.includes(a)),
  );
  // High protein targets need richer dishes: side dishes must beat the day's average.
  const wanted = Math.min(0.35, Math.max(MIN_STRONG, (targets.proteinG * 4 * 1.2) / targets.kcal));
  const next = random(seed);
  const pick = (dishes: LibraryDish[], used: Set<string>) => {
    const free = dishes.filter((d) => !used.has(d.name));
    const liked = free.filter((d) => input.cuisinePrefs.includes(d.cuisine));
    // Favourite cuisines come up more often without crowding out everything else.
    const pool = liked.length > 0 && next() < 0.6 ? liked : free;
    return pool[Math.floor(next() * pool.length)];
  };

  let best: { items: Item[]; score: number } | null = null;
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const used = new Set<string>();
    const items: Item[] = [];
    const add = (slot: MealSlot, dishes: LibraryDish[]) => {
      const dish = pick(dishes, used);
      if (!dish) return;
      used.add(dish.name);
      items.push({ slot, dish, portions: 1 });
    };
    for (const slot of MEAL_SLOTS) {
      const here = allowed.filter((d) => d.mealSlots.includes(slot));
      const rich = here.filter((d) => proteinShare(d) >= wanted);
      const strong = rich.length > 0 ? rich : here.filter((d) => proteinShare(d) >= MIN_STRONG);
      if (slot === 'LUNCH' || slot === 'DINNER') {
        add(slot, here.filter(isStaple));
        add(slot, strong);
      } else {
        add(slot, here);
        add(slot, strong);
      }
    }
    if (MEAL_SLOTS.some((slot) => !items.some((i) => i.slot === slot))) continue;
    const result = improve(items, targets);
    if (!best || result < best.score) best = { items, score: result };
  }
  if (!best) return null;

  const { items } = best;
  const whole = (n: Nutrition): Nutrition => ({
    kcal: Math.round(n.kcal),
    proteinG: Math.round(n.proteinG),
    carbsG: Math.round(n.carbsG),
    fatG: Math.round(n.fatG),
  });
  return {
    meals: MEAL_SLOTS.map((slot) => {
      const here = items.filter((i) => i.slot === slot);
      return {
        slot,
        kcal: Math.round(sum(here).kcal),
        dishes: here.map((i) => ({
          name: i.dish.name,
          servingLabel: i.dish.serving.label,
          portions: i.portions,
          nutrition: whole(sum([i])),
        })),
      };
    }),
    total: whole(sum(items)),
  };
}
