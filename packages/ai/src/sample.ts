import type { CoachContext } from './context';

/** Rule-based reply used when no API key is set. The page labels it as a sample. */
export function sampleReply(c: CoachContext, message: string): string {
  const dish = c.dishes[0];
  if (dish) {
    return `${dish.name}: ${dish.serving} has about ${dish.kcal} kcal and ${dish.proteinG} g protein.${
      c.plan ? ` Your target for the day is ${c.plan.kcal} kcal.` : ''
    }`;
  }
  const exercise = c.exercises[0];
  if (exercise) {
    return `${exercise.name}: ${exercise.cues.join('. ')}. Avoid these: ${exercise.mistakes.join(', ').toLowerCase()}.`;
  }
  if (!c.plan) {
    return 'A trainer needs to check your health answers before I can talk about your plan. Please speak to them at the gym.';
  }
  if (/protein/i.test(message)) {
    return `Your protein target is ${c.plan.proteinG} g a day. Spread it over your meals.`;
  }
  if (/water|paani|pani/i.test(message)) {
    return `Aim for about ${c.plan.waterMl / 1000} litres of water a day, and more on hot days.`;
  }
  if (/workout|exercise|train|gym/i.test(message)) return `Today: ${c.plan.workout}.`;
  if (/eat|food|meal|diet|khana|kha/i.test(message)) {
    return `Today's meals: ${c.plan.meals.join('; ')}.`;
  }
  return `I can answer questions about today's workout, your meals, a dish or how to do an exercise. Try "How many calories in poha?"`;
}
