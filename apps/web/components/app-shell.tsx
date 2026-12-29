import type { ReactNode } from 'react';
import { signOutAction } from '@/app/actions';
import { currentGym } from '@/lib/gym';
import { Button } from './ui/button';

export async function AppShell({
  area,
  nav,
  children,
}: {
  area?: string;
  nav?: ReactNode;
  children: ReactNode;
}) {
  const { name } = await currentGym();
  return (
    <div className={nav ? 'pb-24 sm:pb-0' : undefined}>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl items-center gap-6 px-5 py-3">
          <p className="display text-xl leading-tight">
            {name}
            {area && <span className="font-normal text-muted-foreground"> {area}</span>}
          </p>
          {nav}
          <form action={signOutAction} className="ml-auto">
            <Button variant="outline">Sign out</Button>
          </form>
        </div>
      </header>
      {children}
    </div>
  );
}
