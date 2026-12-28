import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser, homeFor } from '@/lib/require-role';
import { PhoneForm } from './phone-form';

export const metadata = { title: 'Sign in · FitCore Gym' };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
      <PhoneForm />
      <p className="mt-10 text-sm text-muted-foreground">
        Gym staff?{' '}
        <Link href="/staff-login" className="underline">
          Sign in with email
        </Link>
      </p>
    </main>
  );
}
