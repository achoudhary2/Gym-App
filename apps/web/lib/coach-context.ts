import { type CoachContext, matchDishes, matchExercises } from '@fitcore/ai';
import { DIET_LABEL, GOAL_LABEL, servingText, SLOT_LABEL } from './labels';
import { loadLibrary, type Member, planDay } from './member';

/** Collects only what the consent text lists. Injuries stay here: they filter, but are not sent. */
export async function coachContext(m: Member, message: string): Promise<CoachContext> {
  const [{ plan }, library] = await Promise.all([planDay(m), loadLibrary(m.gymId)]);
  const safe = library.exercises.filter(
    (e) => !e.contraindications.some((c) => m.injuries.includes(c)),
  );
  return {
    gymName: m.gym.name,
    firstName: m.user.name.split(' ')[0] ?? '',
    goal: GOAL_LABEL[m.goal],
    dietType: DIET_LABEL[m.dietType],
    allergies: m.allergies,
    plan: plan && {
      ...plan.targets,
      workout: plan.workout
        ? `${plan.workout.focus}: ${plan.workout.exercises.map((e) => e.name).join(', ')}`
        : 'Rest day',
      meals: (plan.menu?.meals ?? []).map(
        (meal) =>
          `${SLOT_LABEL[meal.slot]}: ${meal.dishes.map((d) => `${d.name} (${servingText(d.portions, d.servingLabel)})`).join(' and ')}, ${meal.kcal} kcal`,
      ),
    },
    dishes: matchDishes(message, library.dishes).map((d) => ({
      name: d.name,
      serving: d.serving.label,
      kcal: d.serving.kcal,
      proteinG: d.serving.proteinG,
    })),
    exercises: plan
      ? matchExercises(message, safe).map((e) => ({
          name: e.name,
          cues: e.formCues,
          mistakes: e.commonMistakes,
        }))
      : [],
  };
}
