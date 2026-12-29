import type { Targets } from '@fitcore/core';
import { Barbell } from './barbell';

/** The day's targets as a loaded bar: each plate is as thick as its share of the calories. */
export function MacroBar({ targets }: { targets: Targets }) {
  const macros = [
    { label: 'Protein', grams: targets.proteinG, kcal: targets.proteinG * 4, color: 'red' },
    { label: 'Carbs', grams: targets.carbsG, kcal: targets.carbsG * 4, color: 'blue' },
    { label: 'Fat', grams: targets.fatG, kcal: targets.fatG * 9, color: 'yellow' },
  ] as const;
  const total = macros.reduce((sum, m) => sum + m.kcal, 0);
  const dot = { red: 'bg-plate-red', blue: 'bg-plate-blue', yellow: 'bg-plate-yellow' };
  return (
    <section aria-labelledby="targets" className="overflow-hidden rounded-xl bg-ink text-white">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 px-5 pt-5 sm:px-8 sm:pt-8">
        <h2 id="targets" className="text-lg font-semibold">
          Your target for the day
        </h2>
        <p>
          <span className="display text-5xl tabular-nums sm:text-6xl">
            {targets.kcal.toLocaleString('en-IN')}
          </span>{' '}
          kcal
        </p>
      </div>
      <Barbell
        className="mt-4 h-28 sm:h-36"
        plates={macros.map((m) => ({ color: m.color, width: (m.kcal / total) * 78 }))}
      />
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 px-5 py-5 sm:grid-cols-4 sm:px-8 sm:pb-8">
        {macros.map((m) => (
          <div key={m.label}>
            <dt className="flex items-center gap-2 text-zinc-300">
              <span aria-hidden className={`size-3 rounded-sm ${dot[m.color]}`} />
              {m.label}
            </dt>
            <dd className="text-2xl font-bold tabular-nums">{m.grams} g</dd>
          </div>
        ))}
        <div>
          <dt className="text-zinc-300">Water</dt>
          <dd className="text-2xl font-bold tabular-nums">{targets.waterMl / 1000} litres</dd>
        </div>
      </dl>
    </section>
  );
}
