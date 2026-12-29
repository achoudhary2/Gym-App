import { calculateTargets, planMeals, planWorkout } from '@fitcore/core';
import { getPrisma } from '@fitcore/db';
import Image from 'next/image';
import Link from 'next/link';
import { MacroBar } from '@/components/macro-bar';
import { MealList } from '@/components/meal-list';
import { buttonVariants } from '@/components/ui/button';
import { currentGym } from '@/lib/gym';
import { rupees } from '@/lib/labels';
import { loadLibrary } from '@/lib/member';
import { cn } from '@/lib/utils';
import heroTall from '@/images/hero-tall.webp';
import hero from '@/images/hero.webp';
import phone from '@/images/phone.webp';
import thali from '@/images/thali.webp';
import weights from '@/images/weights.webp';

const joinButton = cn(
  buttonVariants({ size: 'lg' }),
  'bg-plate-yellow text-ink hover:bg-plate-yellow/90',
);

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
  const gym = await currentGym();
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
      <div className="relative isolate flex min-h-[51rem] flex-col overflow-hidden bg-stage text-white sm:min-h-[min(52rem,92svh)]">
        <Image
          src={heroTall}
          alt=""
          fill
          preload
          placeholder="blur"
          sizes="100vw"
          className="hero-image -z-10 object-cover object-bottom sm:hidden"
        />
        <Image
          src={hero}
          alt=""
          fill
          preload
          placeholder="blur"
          sizes="100vw"
          className="hero-image -z-10 hidden object-cover object-right-bottom sm:block xl:object-[70%_100%]"
        />
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
          <p className="display text-2xl">{gym.name}</p>
          <Link
            href="/login"
            className="-mr-3 shrink-0 rounded-md bg-stage/85 px-3 py-2 font-semibold underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </header>
        <div className="mx-auto w-full max-w-6xl px-5 pt-6 sm:pt-[9svh]">
          <h1 className="display text-[clamp(2.2rem,12.3vw,3rem)] sm:text-[clamp(3rem,5.4vw,4.9rem)]">
            <span className="block">
              <span className="block sm:inline">Know what</span> to lift.
            </span>{' '}
            <span className="block">
              <span className="block sm:inline">Know what</span> to eat.
            </span>
          </h1>
          <p className="mt-5 max-w-sm text-lg text-zinc-200">
            A workout and an Indian meal plan for every day, built around your body and your goal.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/login" className={joinButton}>
              Join the gym
            </Link>
            <a
              href="#plans"
              className={cn(
                buttonVariants({ size: 'lg', variant: 'outline' }),
                'border-zinc-400 bg-stage hover:bg-zinc-800',
              )}
            >
              See prices
            </a>
          </div>
        </div>
      </div>

      <main>
        <section aria-labelledby="app" className="bg-stage text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-8 px-5 py-16 sm:py-24 lg:grid-cols-[1.1fr_1fr]">
            <Image
              src={phone}
              alt="The app on a phone, showing a calorie target, protein, carbs, fat and a workout"
              placeholder="blur"
              sizes="(min-width: 1024px) 36rem, 100vw"
              className="reveal rounded-2xl"
            />
            <div>
              <h2 id="app" className="display text-4xl sm:text-5xl">
                Open the app. Your day is ready.
              </h2>
              <p className="mt-5 max-w-md text-lg text-zinc-300">
                Answer a few questions once. After that you see what to train, how much to eat and
                how to do each exercise, every morning.
              </p>
              <p className="mt-4 max-w-md text-lg text-zinc-300">
                Not sure about a dish or an exercise? Ask the assistant.
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="example" className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
          <h2 id="example" className="display text-4xl sm:text-5xl">
            One day with us
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            This is a real plan for an example member: 28 years old, 64 kg, vegetarian, new to the
            gym and here to lose fat.
          </p>
          <div className="mt-8">
            <MacroBar targets={targets} />
          </div>
          <div className="mt-14 grid items-center gap-x-14 gap-y-8 lg:grid-cols-2">
            <Image
              src={thali}
              alt="A steel thali with rotis, rice, dal, palak paneer, curd and cucumber"
              placeholder="blur"
              sizes="(min-width: 1024px) 34rem, 100vw"
              className="reveal rounded-2xl"
            />
            <div>
              <h3 className="display text-3xl">Ghar ka khana, counted for you</h3>
              <p className="mt-3 mb-6 max-w-md text-lg text-muted-foreground">
                {dishes.length} Indian dishes, with calories worked out from the Indian Food
                Composition Tables. Veg, egg, non-veg, vegan or Jain.
              </p>
              {menu && <MealList menu={menu} />}
            </div>
          </div>
          {workout && (
            <div className="mt-16 grid items-center gap-x-14 gap-y-8 lg:grid-cols-2">
              <Image
                src={weights}
                alt="Red, blue, yellow and green kettlebells with dumbbells on a gym floor"
                placeholder="blur"
                sizes="(min-width: 1024px) 34rem, 100vw"
                className="reveal rounded-2xl lg:order-last"
              />
              <div>
                <h3 className="display text-3xl">A workout you can actually follow</h3>
                <p className="mt-3 mb-6 max-w-md text-lg text-muted-foreground">
                  Sets, reps and simple steps for every exercise. It fits your level and leaves out
                  moves that could hurt an injury.
                </p>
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
            </div>
          )}
        </section>

        <section id="plans" aria-labelledby="plans-title" className="border-y bg-card">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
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
          <section aria-labelledby="trainers" className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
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

      <footer className="relative isolate overflow-hidden bg-stage text-white">
        <Image
          src={hero}
          alt=""
          fill
          sizes="100vw"
          className="-z-10 object-cover object-[60%_85%] opacity-35"
        />
        <div className="mx-auto max-w-6xl px-5 py-20 sm:py-28">
          <p className="display max-w-2xl text-5xl sm:text-6xl">Your first day can be today.</p>
          <Link href="/login" className={cn(joinButton, 'mt-8')}>
            Join the gym
          </Link>
          <p className="mt-16 text-sm text-zinc-300">
            {gym.name} gives general fitness guidance, not medical advice.{' '}
            <Link href="/staff-login" className="underline">
              Staff sign in
            </Link>
          </p>
        </div>
      </footer>
    </>
  );
}
