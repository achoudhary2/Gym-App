import { describe, expect, it } from 'vitest';
import { calculateTargets, type TargetInput } from './targets';

const man: TargetInput = {
  sex: 'MALE',
  ageYears: 30,
  heightCm: 175,
  weightKg: 80,
  goal: 'GENERAL',
  activityLevel: 'MODERATE',
};

describe('calculateTargets', () => {
  it('matches the formula worked by hand', () => {
    // 800 + 1093.75 - 150 + 5 = 1748.75; x 1.55 = 2710.56
    expect(calculateTargets(man)).toMatchObject({ bmr: 1749, tdee: 2711, kcal: 2711 });
    // 600 + 1000 - 150 - 161 = 1289
    const woman = { ...man, sex: 'FEMALE', heightCm: 160, weightKg: 60 } as const;
    expect(calculateTargets(woman).bmr).toBe(1289);
  });
  it('adjusts calories by goal, with caps', () => {
    const kcal = (goal: TargetInput['goal'], extra = {}) =>
      calculateTargets({ ...man, goal, ...extra }).kcal;
    expect(kcal('FAT_LOSS')).toBe(2236); // -17.5%
    expect(kcal('FAT_LOSS', { activityLevel: 'VERY_ACTIVE' })).toBe(2823); // capped at -500
    expect(kcal('MUSCLE_GAIN')).toBe(2982); // +10%
    expect(kcal('RECOMP')).toBe(2507); // -7.5%
    expect(kcal('ENDURANCE')).toBe(2711);
  });
  it('never goes under the safety floors', () => {
    const small = { ...man, heightCm: 145, weightKg: 42, ageYears: 60, goal: 'FAT_LOSS' } as const;
    const sedentary = { ...small, activityLevel: 'SEDENTARY' } as const;
    expect(calculateTargets({ ...sedentary, sex: 'FEMALE' }).kcal).toBe(1200);
    expect(calculateTargets({ ...sedentary, sex: 'MALE' }).kcal).toBe(1500);
    const heavy = calculateTargets({ ...sedentary, sex: 'FEMALE', weightKg: 150 });
    expect(heavy.fatG).toBeGreaterThanOrEqual(90);
    expect(heavy.carbsG).toBeGreaterThanOrEqual(0);
  });
  it('gives under-18s no deficit, but allows a surplus', () => {
    const teen = { ...man, ageYears: 16 };
    const base = calculateTargets(teen).tdee;
    expect(calculateTargets({ ...teen, goal: 'FAT_LOSS' }).kcal).toBe(base);
    expect(calculateTargets({ ...teen, goal: 'RECOMP' }).kcal).toBe(base);
    expect(calculateTargets({ ...teen, goal: 'MUSCLE_GAIN' }).kcal).toBeGreaterThan(base);
  });
  it('has macros that add up to the calories', () => {
    const t = calculateTargets({ ...man, goal: 'FAT_LOSS' });
    expect(t.proteinG).toBe(160);
    expect(t.waterMl).toBe(2800);
    expect(Math.abs(t.proteinG * 4 + t.carbsG * 4 + t.fatG * 9 - t.kcal)).toBeLessThan(10);
  });
});
