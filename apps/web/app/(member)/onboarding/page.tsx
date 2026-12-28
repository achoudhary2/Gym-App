import { getPrisma } from '@fitcore/db';
import { redirect } from 'next/navigation';
import { requirePageRole } from '@/lib/require-role';
import { Wizard } from './wizard';

export const metadata = { title: 'Set up your profile · FitCore Gym' };

export default async function OnboardingPage() {
  const user = await requirePageRole('MEMBER');
  const profile = await getPrisma().memberProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (profile) redirect('/today');
  return <Wizard />;
}
