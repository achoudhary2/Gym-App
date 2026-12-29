import type { EXPERIENCE_LEVELS, WEEKDAYS } from '@fitcore/shared';
import type { Goal } from './targets';

export type Weekday = (typeof WEEKDAYS)[number];
export type Experience = (typeof EXPERIENCE_LEVELS)[number];
export type Muscle =
  | 'CHEST'
  | 'BACK'
  | 'SHOULDERS'
  | 'BICEPS'
  | 'TRICEPS'
  | 'QUADS'
  | 'HAMSTRINGS'
  | 'GLUTES'
  | 'CALVES'
  | 'CORE'
  | 'CARDIO';

export interface LibraryExercise {
  name: string;
  muscleGroup: Muscle;
  equipment: string;
  level: Experience;
  formCues: string[];
  commonMistakes: string[];
  contraindications: string[];
}
export interface PlannedExercise extends LibraryExercise {
  sets: number;
  reps: string;
  restSec: number;
}
export interface Workout {
  focus: string;
  exercises: PlannedExercise[];
}
export interface WorkoutInput {
  trainingDays: Weekday[];
  experience: Experience;
  goal: Goal;
  injuries: string[];
}

const ORDER: Weekday[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const LEVEL: Record<Experience, number> = { BEGINNER: 0, INTERMEDIATE: 1, ADVANCED: 2 };

interface Day {
  focus: string;
  muscles: Muscle[];
}
const FULL_A: Day = {
  focus: 'Full body A',
  muscles: ['QUADS', 'CHEST', 'BACK', 'HAMSTRINGS', 'SHOULDERS', 'CORE'],
};
const FULL_B: Day = {
  focus: 'Full body B',
  muscles: ['GLUTES', 'BACK', 'CHEST', 'QUADS', 'BICEPS', 'CORE'],
};
const FULL_C: Day = {
  focus: 'Full body C',
  muscles: ['HAMSTRINGS', 'SHOULDERS', 'BACK', 'QUADS', 'TRICEPS', 'CALVES'],
};
const UPPER: Day = {
  focus: 'Upper body',
  muscles: ['CHEST', 'BACK', 'SHOULDERS', 'BACK', 'BICEPS', 'TRICEPS'],
};
const LOWER: Day = {
  focus: 'Lower body',
  muscles: ['QUADS', 'HAMSTRINGS', 'GLUTES', 'QUADS', 'CALVES', 'CORE'],
};
const PUSH: Day = {
  focus: 'Push',
  muscles: ['CHEST', 'SHOULDERS', 'CHEST', 'SHOULDERS', 'TRICEPS', 'TRICEPS'],
};
const PULL: Day = { focus: 'Pull', muscles: ['BACK', 'BACK', 'BACK', 'BICEPS', 'BICEPS', 'CORE'] };
const LEGS: Day = {
  focus: 'Legs',
  muscles: ['QUADS', 'HAMSTRINGS', 'QUADS', 'GLUTES', 'CALVES', 'CORE'],
};
const CARDIO_DAY: Day = { focus: 'Cardio and core', muscles: ['CARDIO', 'CORE', 'CORE'] };

function split(days: number, experience: Experience): Day[] {
  const beginner = experience === 'BEGINNER';
  if (days <= 3) return beginner ? [FULL_A, FULL_B] : [FULL_A, FULL_B, FULL_C];
  if (days === 4) return [UPPER, LOWER];
  return beginner ? [FULL_A, CARDIO_DAY, FULL_B, CARDIO_DAY] : [PUSH, PULL, LEGS];
}

const COMPOUND: Muscle[] = ['CHEST', 'BACK', 'QUADS', 'HAMSTRINGS', 'GLUTES'];

function dose(muscle: Muscle, experience: Experience) {
  if (muscle === 'CARDIO') return { sets: 1, reps: '20 to 30 min, easy pace', restSec: 0 };
  if (muscle === 'CORE') return { sets: 3, reps: '10 to 15 reps or 30 sec', restSec: 45 };
  const sets = experience === 'BEGINNER' ? 3 : 4;
  return COMPOUND.includes(muscle)
    ? { sets, reps: '8 to 12', restSec: 90 }
    : { sets: 3, reps: '10 to 15', restSec: 60 };
}

/** Today's session, or null on a rest day. The same inputs always give the same session. */
export function planWorkout(
  input: WorkoutInput,
  today: Weekday,
  library: LibraryExercise[],
): Workout | null {
  const days = ORDER.filter((d) => input.trainingDays.includes(d));
  const index = days.indexOf(today);
  if (index === -1) return null;

  const week = split(days.length, input.experience);
  const day = week[index % week.length] as Day;
  const muscles = [...day.muscles];
  const wantsCardio = input.goal === 'FAT_LOSS' || input.goal === 'ENDURANCE';
  if (wantsCardio && index < 3 && !muscles.includes('CARDIO')) muscles.push('CARDIO');

  const safe = library
    .filter(
      (e) =>
        LEVEL[e.level] <= LEVEL[input.experience] &&
        !e.contraindications.some((c) => input.injuries.includes(c)),
    )
    // Harder exercises first, so experienced members are not given only beginner ones.
    .sort((a, b) => LEVEL[b.level] - LEVEL[a.level] || a.name.localeCompare(b.name));

  const used = new Set<string>();
  const exercises: PlannedExercise[] = [];
  for (const muscle of muscles) {
    const options = safe.filter((e) => e.muscleGroup === muscle && !used.has(e.name));
    const chosen = options[index % options.length];
    if (!chosen) continue; // every option for this muscle could hurt an injury
    used.add(chosen.name);
    exercises.push({ ...chosen, ...dose(muscle, input.experience) });
  }
  return { focus: day.focus, exercises };
}

export function nextTrainingDay(trainingDays: Weekday[], today: Weekday): Weekday | null {
  const start = ORDER.indexOf(today);
  for (let i = 1; i <= 7; i++) {
    const day = ORDER[(start + i) % 7] as Weekday;
    if (trainingDays.includes(day)) return day;
  }
  return null;
}
