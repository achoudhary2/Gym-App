import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
      <h1 className="text-4xl font-semibold tracking-tight">FitCore Gym</h1>
      <p className="mt-3 text-lg text-muted-foreground">
        Your workouts, meals and membership in one place.
      </p>
      <nav aria-label="Sign in" className="mt-8 flex flex-col gap-3">
        <Link href="/login" className={buttonVariants({ size: 'lg' })}>
          Sign in or join
        </Link>
        <Link href="/staff-login" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
          Staff sign in
        </Link>
      </nav>
    </main>
  );
}
