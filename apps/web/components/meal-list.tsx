import type { MealPlan } from '@fitcore/core';
import { servingText, SLOT_LABEL } from '@/lib/labels';

export function MealList({ menu }: { menu: MealPlan }) {
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {menu.meals.map((meal) => (
        <li key={meal.slot} className="p-4">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-semibold">{SLOT_LABEL[meal.slot]}</h3>
            <p className="text-muted-foreground tabular-nums">{meal.kcal} kcal</p>
          </div>
          <ul className="mt-1 space-y-1">
            {meal.dishes.map((d) => (
              <li key={d.name}>
                {d.name}{' '}
                <span className="text-muted-foreground">
                  {servingText(d.portions, d.servingLabel)}
                </span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
