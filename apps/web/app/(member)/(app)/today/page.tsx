import { getPrisma } from '@fitcore/db';
import { localDate } from '@fitcore/shared';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { MacroBar } from '@/components/macro-bar';
import { MealList } from '@/components/meal-list';
import { buttonVariants } from '@/components/ui/button';
import { WorkoutList } from '@/components/workout-list';
import { DAY_LABEL, shortDate } from '@/lib/labels';
import { type DayPlan, loadMember, planDay } from '@/lib/member';
import { recentNews } from '@/lib/messages';
import { requirePageRole } from '@/lib/require-role';

export const metadata = { title: 'Today' };

const MENUS = 5;

export default async function TodayPage({ searchParams }: PageProps<'/today'>) {
  const user = await requirePageRole('MEMBER');
  const member = await loadMember(user.id);
  if (!member) redirect('/onboarding');
  const requested = Number((await searchParams).menu);
  const menu = Number.isInteger(requested) && requested > 0 && requested < MENUS ? requested : 0;
  const [{ date, day, plan }, news] = await Promise.all([
    planDay(member, menu),
    recentNews(getPrisma(), member.gymId),
  ]);

  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="display text-4xl sm:text-5xl">Hi {member.user.name.split(' ')[0]}</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        {DAY_LABEL[day]}, {shortDate(date)}
      </p>
      {news.length > 0 && (
        <section aria-labelledby="news" className="mt-6 rounded-xl border bg-card p-5">
          <h2 id="news" className="text-xl font-semibold">
            News from the gym
          </h2>
          <ul className="mt-3 space-y-3">
            {news.map((n) => (
              <li key={n.id}>
                <p className="whitespace-pre-line">{n.message}</p>
                <p className="text-sm text-muted-foreground">
                  {shortDate(localDate(n.createdAt, member.gym.timezone))}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {plan ? (
        <Plan plan={plan} date={date} menu={menu} gymName={member.gym.name} />
      ) : (
        <section className="mt-8 max-w-xl rounded-xl border bg-card p-6">
          <h2 className="text-xl font-semibold">Your plan needs a quick check first</h2>
          <p className="mt-2">
            Because of your age or your health answers, someone at the gym has to look at them
            before you start. Talk to your trainer on your next visit. If you said yes to a health
            question, check with your doctor too.
          </p>
          <Link
            href="/profile"
            className={buttonVariants({ variant: 'outline', className: 'mt-5' })}
          >
            Review my answers
          </Link>
        </section>
      )}
    </main>
  );
}

function Plan({
  plan,
  date,
  menu,
  gymName,
}: {
  plan: DayPlan;
  date: string;
  menu: number;
  gymName: string;
}) {
  const { targets, workout, nextDay, menu: meals } = plan;
  const short = meals ? targets.proteinG - meals.total.proteinG : 0;
  return (
    <>
      <div className="mt-6">
        <MacroBar targets={targets} />
      </div>
      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="workout">
          <h2 id="workout" className="display text-2xl">
            {workout ? workout.focus : 'Rest day'}
          </h2>
          {workout ? (
            <WorkoutList
              exercises={workout.exercises}
              storageKey={`workout:${date}`}
              share={{ gymName, focus: workout.focus }}
            />
          ) : (
            <p className="mt-2 rounded-xl border bg-card p-4">
              No training today. A walk and good sleep help you recover.
              {nextDay && ` Your next session is on ${DAY_LABEL[nextDay]}.`}
            </p>
          )}
        </section>
        <section aria-labelledby="meals">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="meals" className="display text-2xl">
              Today&apos;s meals
            </h2>
            {meals && (
              <Link
                href={`/today?menu=${(menu + 1) % MENUS}`}
                scroll={false}
                className={buttonVariants({ variant: 'outline' })}
              >
                Show another menu
              </Link>
            )}
          </div>
          {meals ? (
            <>
              <p className="mt-1 mb-4 text-muted-foreground tabular-nums">
                {meals.total.kcal.toLocaleString('en-IN')} kcal, {meals.total.proteinG} g protein
              </p>
              <MealList menu={meals} />
              {short > targets.proteinG * 0.1 && (
                <p className="mt-3 text-sm">
                  This menu is {short} g short of your protein target. Try another menu, or ask your
                  trainer how to add more.
                </p>
              )}
              <p className="mt-3 text-sm text-muted-foreground">
                Calculated from standard recipes with the Indian Food Composition Tables 2017. Your
                own cooking and portions can differ. If you have an allergy, always check the
                ingredients.
              </p>
            </>
          ) : (
            <p className="mt-2 rounded-xl border bg-card p-4">
              We could not build a menu that fits your diet and allergies. Ask your trainer for
              help.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
