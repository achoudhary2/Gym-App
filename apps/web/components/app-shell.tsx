import type { ReactNode } from 'react';
import { signOutAction } from '@/app/actions';
import { Button } from './ui/button';

export function AppShell({
  area,
  name,
  children,
}: {
  area: string;
  name: string;
  children: ReactNode;
}) {
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-6 py-3">
          <p className="min-w-0 truncate">
            <span className="font-semibold">FitCore {area}</span>
            <span className="text-muted-foreground"> · {name}</span>
          </p>
          <form action={signOutAction}>
            <Button variant="outline">Sign out</Button>
          </form>
        </div>
      </header>
      {children}
    </>
  );
}
