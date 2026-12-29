import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser, homeFor } from '@/lib/require-role';
import { SignInFrame } from '@/components/sign-in-frame';
import { StaffForm } from './staff-form';

export const metadata = { title: 'Staff sign in' };

export default async function StaffLoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));
  return (
    <SignInFrame>
      <h1 className="display text-4xl">Staff sign in</h1>
      <StaffForm />
      <p className="mt-10 text-sm text-muted-foreground">
        Gym member?{' '}
        <Link href="/login" className="underline">
          Sign in with your phone
        </Link>
      </p>
    </SignInFrame>
  );
}
