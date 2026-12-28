import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { requirePageRole } from '@/lib/require-role';

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await requirePageRole('OWNER', 'TRAINER');
  return (
    <AppShell area="Trainer" name={user.name}>
      {children}
    </AppShell>
  );
}
