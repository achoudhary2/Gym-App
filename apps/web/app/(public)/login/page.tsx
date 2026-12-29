import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser, homeFor } from '@/lib/require-role';
import { SignInFrame } from '@/components/sign-in-frame';
import { PhoneForm } from './phone-form';

export const metadata = { title: 'Sign in' };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));
  return (
    <SignInFrame>
      <PhoneForm />
      <p className="mt-10 text-sm text-muted-foreground">
        Gym staff?{' '}
        <Link href="/staff-login" className="underline">
          Sign in with email
        </Link>
      </p>
    </SignInFrame>
  );
}
