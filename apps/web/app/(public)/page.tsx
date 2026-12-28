import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

const areas = [
  { href: '/today', label: 'Member' },
  { href: '/trainer', label: 'Trainer' },
  { href: '/admin', label: 'Owner' },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
      <h1 className="text-4xl font-semibold tracking-tight">FitCore Gym</h1>
      <p className="mt-3 text-lg text-muted-foreground">
        Your workouts, meals and membership in one place.
      </p>
      <nav aria-label="Areas" className="mt-8 flex flex-col gap-3">
        {areas.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className={buttonVariants({ variant: 'outline', size: 'lg' })}
          >
            {label}
          </Link>
        ))}
      </nav>
    </main>
  );
}
