import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser, homeFor } from '@/lib/require-role';
import { StaffForm } from './staff-form';

export const metadata = { title: 'Staff sign in · FitCore Gym' };

export default async function StaffLoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Staff sign in</h1>
      <StaffForm />
      <p className="mt-10 text-sm text-muted-foreground">
        Gym member?{' '}
        <Link href="/login" className="underline">
          Sign in with your phone
        </Link>
      </p>
    </main>
  );
}
