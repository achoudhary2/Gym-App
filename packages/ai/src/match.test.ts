import { expect, it } from 'vitest';
import { matchDishes, matchExercises } from './match';

const dishes = [
  { name: 'Toor dal tadka', aliases: ['dal', 'yellow dal'] },
  { name: 'Dal makhani', aliases: ['kaali dal'] },
  { name: 'Phulka', aliases: ['roti', 'chapati'] },
  { name: 'Boiled eggs', aliases: ['egg'] },
];
const names = (list: { name: string }[]) => list.map((x) => x.name);

it('finds dishes by name or alias, most specific first', () => {
  expect(names(matchDishes('calories in dal makhani and 2 rotis?', dishes))).toEqual([
    'Dal makhani',
    'Phulka',
    'Toor dal tadka',
  ]);
  expect(matchDishes('I pedalled for an hour', dishes)).toEqual([]);
});

it('finds exercises by movement', () => {
  const exercises = [
    { name: 'Goblet squat' },
    { name: 'Barbell back squat' },
    { name: 'Leg press' },
  ];
  expect(names(matchExercises('How do I do goblet squats?', exercises))[0]).toBe('Goblet squat');
  expect(matchExercises('my leg is tired', exercises)).toEqual([]);
});
