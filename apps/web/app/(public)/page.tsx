import { calculateTargets, planMeals, planWorkout } from '@fitcore/core';
import { getPrisma } from '@fitcore/db';
import Link from 'next/link';
import { Barbell } from '@/components/barbell';
import { MacroBar } from '@/components/macro-bar';
import { MealList } from '@/components/meal-list';
import { buttonVariants } from '@/components/ui/button';
import { rupees } from '@/lib/labels';
import { loadLibrary } from '@/lib/member';

export const dynamic = 'force-dynamic'; // prices come from the database

/** A made-up member, run through the real planner, so visitors see exactly what they would get. */
const EXAMPLE = {
  sex: 'FEMALE',
  ageYears: 28,
  heightCm: 163,
  weightKg: 64,
  goal: 'FAT_LOSS',
  activityLevel: 'LIGHT',
  dietType: 'VEG',
  allergies: [],
  cuisinePrefs: [],
  trainingDays: ['MON', 'WED', 'FRI'],
  experience: 'BEGINNER',
  injuries: [],
} satisfies Parameters<typeof calculateTargets>[0] &
  Parameters<typeof planMeals>[0] &
  Parameters<typeof planWorkout>[0];

export default async function HomePage() {
  const prisma = getPrisma();
  const gym = await prisma.gym.findFirstOrThrow({ orderBy: { createdAt: 'asc' } });
  const [plans, trainers, { exercises, dishes }] = await Promise.all([
    prisma.membershipPlan.findMany({
      where: { gymId: gym.id, isActive: true },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.user.findMany({
      where: { gymId: gym.id, role: 'TRAINER', status: 'ACTIVE' },
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
    loadLibrary(gym.id),
  ]);
  const targets = calculateTargets(EXAMPLE);
  const workout = planWorkout(EXAMPLE, 'MON', exercises);
  const menu = planMeals(EXAMPLE, targets, dishes, 'home');

  return (
    <>
      <div className="bg-ink text-white">
        <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <p className="display text-2xl">FitCore</p>
          <Link
            href="/login"
            className="rounded-sm py-2 font-semibold underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </header>
        <div className="mx-auto max-w-5xl px-5 pt-12 sm:pt-20">
          <h1 className="display max-w-3xl text-5xl sm:text-7xl">
            Know what to lift. Know what to eat.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-zinc-300">
            Join the gym and get a workout and an Indian meal plan for every day, built around your
            body, your goal and the food you like.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/login"
              className={buttonVariants({
                size: 'lg',
                className: 'bg-plate-yellow text-ink hover:bg-plate-yellow/90',
              })}
            >
              Join the gym
            </Link>
            <a
              href="#plans"
              className={buttonVariants({
                size: 'lg',
                variant: 'outline',
                className: 'border-zinc-500 bg-transparent hover:bg-white/10',
              })}
            >
              See prices
            </a>
          </div>
        </div>
        <div className="mt-10 pb-12 pl-[8vw] sm:mt-14 sm:pb-16">
          <Barbell
            className="h-48 sm:h-72"
            plates={[
              { color: 'red', width: 11 },
              { color: 'red', width: 11 },
              { color: 'blue', width: 9 },
              { color: 'yellow', width: 7 },
              { color: 'green', width: 5 },
            ]}
          />
        </div>
      </div>

      <main>
        <section aria-labelledby="example" className="mx-auto max-w-5xl px-5 py-16 sm:py-24">
          <h2 id="example" className="display text-3xl sm:text-5xl">
            One day with FitCore
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            This is a real plan for an example member: 28 years old, 64 kg, vegetarian, new to the
            gym and here to lose fat.
          </p>
          <div className="mt-8">
            <MacroBar targets={targets} />
          </div>
          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            {workout && (
              <div>
                <h3 className="mb-3 text-xl font-semibold">Workout: {workout.focus}</h3>
                <ul className="divide-y rounded-xl border bg-card">
                  {workout.exercises.map((e) => (
                    <li key={e.name} className="flex justify-between gap-4 p-4">
                      <span>{e.name}</span>
                      <span className="text-right text-muted-foreground">
                        {e.muscleGroup === 'CARDIO' ? e.reps : `${e.sets} × ${e.reps}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {menu && (
              <div>
                <h3 className="mb-3 text-xl font-semibold">Meals</h3>
                <MealList menu={menu} />
              </div>
            )}
          </div>
          <p className="mt-10 max-w-2xl text-lg">
            Not sure about a dish or an exercise? Ask the assistant in the app. It knows your plan
            and answers in seconds.
          </p>
        </section>

        <section id="plans" aria-labelledby="plans-title" className="border-y bg-card">
          <div className="mx-auto max-w-5xl px-5 py-16 sm:py-24">
            <h2 id="plans-title" className="display text-3xl sm:text-5xl">
              Membership
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Every membership includes the app. Pay at the gym or by UPI.
            </p>
            <ul className="mt-8 divide-y border-y">
              {plans.map((p) => {
                const price = p.priceInr.toNumber();
                const months = Math.round(p.durationDays / 30.4);
                return (
                  <li
                    key={p.id}
                    className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 py-5 sm:grid-cols-[1.2fr_1fr_auto]"
                  >
                    <h3 className="text-xl font-semibold">{p.name}</h3>
                    <p className="display text-3xl tabular-nums sm:order-last sm:text-right">
                      {rupees(price)}
                    </p>
                    <p className="text-muted-foreground">
                      {months > 1
                        ? `${months} months, about ${rupees(Math.round(price / months))} a month`
                        : 'One month'}
                      {p.includesPT && ', with personal training'}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {trainers.length > 0 && (
          <section aria-labelledby="trainers" className="mx-auto max-w-5xl px-5 py-16 sm:py-24">
            <h2 id="trainers" className="display text-3xl sm:text-5xl">
              Trainers
            </h2>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
              If you have a health condition or an injury, a trainer checks your plan before you
              start.
            </p>
            <ul className="mt-6 flex flex-wrap gap-x-10 gap-y-3 text-xl font-semibold">
              {trainers.map((t) => (
                <li key={t.id}>{t.name}</li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <footer className="bg-ink text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-6 px-5 py-12">
          <p className="display text-3xl">Ready to start?</p>
          <Link
            href="/login"
            className={buttonVariants({
              size: 'lg',
              className: 'bg-plate-yellow text-ink hover:bg-plate-yellow/90',
            })}
          >
            Join the gym
          </Link>
          <p className="w-full text-sm text-zinc-300">
            FitCore gives general fitness guidance, not medical advice.{' '}
            <Link href="/staff-login" className="underline">
              Staff sign in
            </Link>
          </p>
        </div>
      </footer>
    </>
  );
}
