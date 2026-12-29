import type { Goal, MealSlot, Weekday } from '@fitcore/core';

export const GOAL_LABEL: Record<Goal, string> = {
  FAT_LOSS: 'Lose fat',
  MUSCLE_GAIN: 'Build muscle',
  RECOMP: 'Lose fat and build muscle',
  ENDURANCE: 'Improve endurance',
  GENERAL: 'Stay fit',
};
export const DIET_LABEL = {
  VEG: 'Vegetarian',
  EGG: 'Vegetarian plus eggs',
  NON_VEG: 'Non-vegetarian',
  VEGAN: 'Vegan',
  JAIN: 'Jain',
};
export const ACTIVITY_LABEL = {
  SEDENTARY: 'Mostly sitting',
  LIGHT: 'Lightly active',
  MODERATE: 'Moderately active',
  ACTIVE: 'Very active',
  VERY_ACTIVE: 'Extremely active',
};
export const EXPERIENCE_LABEL = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
};
export const SLOT_LABEL: Record<MealSlot, string> = {
  BREAKFAST: 'Breakfast',
  LUNCH: 'Lunch',
  SNACK: 'Snack',
  DINNER: 'Dinner',
};
export const DAY_LABEL: Record<Weekday, string> = {
  MON: 'Monday',
  TUE: 'Tuesday',
  WED: 'Wednesday',
  THU: 'Thursday',
  FRI: 'Friday',
  SAT: 'Saturday',
  SUN: 'Sunday',
};

export const rupees = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

/** "28 Dec 2026" from YYYY-MM-DD. */
export const shortDate = (date: string) =>
  new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(date));

export const words = (key: string) => key.replace('_', ' ').replace(/\bbp\b/, 'BP');

/** "1½ bowls" from 1.5 portions of "1 bowl". Mixed servings such as "2 eggs + 2 slices" keep "1.5 ×". */
export function servingText(portions: number, label: string) {
  if (portions === 1) return label;
  const match = /^(\d+) ([a-z ]+)$/.exec(label);
  if (!match) return `${portions} × ${label}`;
  const total = Number(match[1]) * portions;
  if (!Number.isInteger(total * 2)) return `${portions} × ${label}`;
  const whole = Math.floor(total);
  const amount = `${whole || ''}${total > whole ? '½' : ''}`;
  const [unit = '', ...rest] = (match[2] ?? '').split(/(?= in )/);
  const one = unit.replace(/s$/, (end) => (unit.endsWith('ss') ? end : ''));
  const many = /^(large|medium)$/.test(one) ? one : one + (/(ss|ch)$/.test(one) ? 'es' : 's');
  return `${amount} ${total > 1 ? many : one}${rest.join('')}`;
}
