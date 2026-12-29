import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { MainNav } from '@/components/nav-links';
import { requirePageRole } from '@/lib/require-role';

export default async function Layout({ children }: { children: ReactNode }) {
  await requirePageRole('OWNER');
  return (
    <AppShell area="Owner" nav={<MainNav area="owner" />}>
      {children}
    </AppShell>
  );
}
