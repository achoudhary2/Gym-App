import { expect, test } from 'vitest';
import { servingText, words } from './labels';

test.each([
  [1, '1 bowl', '1 bowl'],
  [0.5, '1 bowl', '½ bowl'],
  [1.5, '1 small bowl', '1½ small bowls'],
  [2, '1 glass', '2 glasses'],
  [0.5, '2 pieces', '1 piece'],
  [1.5, '1 scoop in water', '1½ scoops in water'],
  [2, '1 large', '2 large'],
  [1.5, '2 eggs + 2 slices', '1.5 × 2 eggs + 2 slices'],
  [0.25, '1 bowl', '0.25 × 1 bowl'],
])('%s portions of %s is %s', (portions, label, text) => {
  expect(servingText(portions, label)).toBe(text);
});

test('health answers read as words', () => {
  expect(words('high_bp')).toBe('high BP');
  expect(words('heart_condition')).toBe('heart condition');
});
