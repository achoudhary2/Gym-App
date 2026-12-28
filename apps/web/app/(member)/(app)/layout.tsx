import { getPrisma } from '@fitcore/db';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { requirePageRole } from '@/lib/require-role';

export default async function MemberLayout({ children }: { children: ReactNode }) {
  const user = await requirePageRole('MEMBER');
  const profile = await getPrisma().memberProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (!profile) redirect('/onboarding');
  return (
    <AppShell area="Member" name={user.name}>
      {children}
    </AppShell>
  );
}
