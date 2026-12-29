const words = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((w) => (w.length > 3 ? w.replace(/s$/, '') : w));

/** True when all words of the phrase appear next to each other in the message. */
function contains(message: string[], phrase: string[]) {
  return message.some((_, i) => phrase.every((w, j) => message[i + j] === w));
}

/** Library dishes named in a message, most specific name first. */
export function matchDishes<T extends { name: string; aliases: string[] }>(
  message: string,
  dishes: T[],
  limit = 3,
): T[] {
  const text = words(message);
  return dishes
    .map((dish) => ({
      dish,
      length: Math.max(
        0,
        ...[dish.name, ...dish.aliases]
          .map(words)
          .filter((p) => p.length > 0 && contains(text, p))
          .map((p) => p.join(' ').length),
      ),
    }))
    .filter((m) => m.length > 0)
    .sort((a, b) => b.length - a.length)
    .slice(0, limit)
    .map((m) => m.dish);
}

/** Exercises whose movement (the last word, such as "squat") is mentioned, best match first. */
export function matchExercises<T extends { name: string }>(
  message: string,
  exercises: T[],
  limit = 2,
): T[] {
  const text = new Set(words(message));
  return exercises
    .map((exercise) => {
      const name = words(exercise.name);
      const hits = name.filter((w) => text.has(w)).length;
      return { exercise, hits, share: hits / name.length, movement: text.has(name.at(-1) ?? '') };
    })
    .filter((m) => m.movement)
    .sort((a, b) => b.hits - a.hits || b.share - a.share)
    .slice(0, limit)
    .map((m) => m.exercise);
}
