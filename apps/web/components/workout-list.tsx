'use client';

import type { PlannedExercise } from '@fitcore/core';
import { useSyncExternalStore } from 'react';
import { ShareWorkout } from './share-workout';

const EVENT = 'fitcore-workout';
const subscribe = (notify: () => void) => {
  window.addEventListener(EVENT, notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener(EVENT, notify);
    window.removeEventListener('storage', notify);
  };
};

/** Ticks are kept in this browser for the day; they are not saved to the account. */
export function WorkoutList({
  exercises,
  storageKey,
  share,
}: {
  exercises: PlannedExercise[];
  storageKey: string;
  share: { gymName: string; focus: string };
}) {
  const stored = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(storageKey) ?? '',
    () => '',
  );
  const done = new Set(stored.split('|').filter(Boolean));
  const count = exercises.filter((e) => done.has(e.name)).length;

  function toggle(name: string) {
    if (done.has(name)) done.delete(name);
    else done.add(name);
    localStorage.setItem(storageKey, [...done].join('|'));
    window.dispatchEvent(new Event(EVENT));
  }

  return (
    <>
      <p aria-live="polite" className="mt-1 text-muted-foreground">
        {count === exercises.length
          ? 'All done. Great work today!'
          : `${count} of ${exercises.length} exercises done`}
      </p>
      {count === exercises.length && <ShareWorkout {...share} exercises={count} />}
      <ul className="mt-4 divide-y rounded-xl border bg-card">
        {exercises.map((e) => (
          <li key={e.name} className="flex gap-4 p-4">
            <input
              type="checkbox"
              id={`done-${e.name}`}
              checked={done.has(e.name)}
              onChange={() => toggle(e.name)}
              aria-label={`Done: ${e.name}`}
              className="mt-0.5 size-6 shrink-0 accent-primary"
            />
            <div className="min-w-0 flex-1">
              <label
                htmlFor={`done-${e.name}`}
                className={
                  done.has(e.name) ? 'font-semibold line-through opacity-60' : 'font-semibold'
                }
              >
                {e.name}
              </label>
              <p className="text-muted-foreground">
                {e.muscleGroup === 'CARDIO' ? e.reps : `${e.sets} sets of ${e.reps}`}
                {e.restSec > 0 && `, rest ${e.restSec} sec`}
              </p>
              <details className="mt-1">
                <summary className="w-fit cursor-pointer py-1 text-sm font-medium text-primary">
                  How to do it
                </summary>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                  {e.formCues.map((cue) => (
                    <li key={cue}>{cue}</li>
                  ))}
                </ul>
                <p className="mt-2 text-sm text-muted-foreground">
                  Avoid: {e.commonMistakes.join(', ').toLowerCase()}.
                </p>
              </details>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
