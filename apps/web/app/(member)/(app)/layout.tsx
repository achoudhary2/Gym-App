import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { MemberNav } from '@/components/nav-links';
import { loadMember } from '@/lib/member';
import { requirePageRole } from '@/lib/require-role';

export default async function MemberLayout({ children }: { children: ReactNode }) {
  const user = await requirePageRole('MEMBER');
  if (!(await loadMember(user.id))) redirect('/onboarding');
  return <AppShell nav={<MemberNav />}>{children}</AppShell>;
}
