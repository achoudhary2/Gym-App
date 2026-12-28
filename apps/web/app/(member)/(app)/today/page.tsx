import { getPrisma } from '@fitcore/db';
import { redirect } from 'next/navigation';
import { requirePageRole } from '@/lib/require-role';

export const metadata = { title: 'Today · FitCore Gym' };

export default async function TodayPage() {
  const user = await requirePageRole('MEMBER');
  const profile = await getPrisma().memberProfile.findUnique({
    where: { userId: user.id },
    select: { healthScreenings: { orderBy: { createdAt: 'desc' }, take: 1 } },
  });
  if (!profile) redirect('/onboarding');
  const screening = profile.healthScreenings[0];
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Welcome, {user.name}</h1>
      <p className="mt-3 text-lg">
        Your profile is saved. Your workout and meals will appear here.
      </p>
      {screening?.needsDoctorClearance && !screening.clearedAt && (
        <p className="mt-6 rounded-md border p-4">
          Because of your health answers, please check with your doctor before you start training. A
          trainer will also review your plan before you see it.
        </p>
      )}
    </main>
  );
}
