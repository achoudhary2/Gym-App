'use server';

import { getPrisma } from '@fitcore/db';
import { createOtpSender } from '@fitcore/messaging';
import { normalizeIndianMobile, onboardingSchema } from '@fitcore/shared';
import { AuthError } from 'next-auth';
import { redirect } from 'next/navigation';
import { signIn, signOut } from '@/lib/auth';
import { requestOtp } from '@/lib/otp';
import { AccessError, requireRole } from '@/lib/require-role';
import { saveOnboarding } from '@/lib/save-onboarding';

export interface FormState {
  error?: string;
  /** Set once a code has been sent, which moves the form to its second step. */
  phone?: string;
}

const text = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
};

export async function sendCode(_: FormState, form: FormData): Promise<FormState> {
  const phone = normalizeIndianMobile(text(form, 'phone'));
  if (!phone) return { error: 'Enter a 10-digit Indian mobile number' };
  const result = await requestOtp(getPrisma(), createOtpSender(), phone);
  if (result === 'rate_limited')
    return { error: 'Too many codes requested. Try again in an hour.' };
  if (result === 'failed') return { error: 'We could not send the code. Try again in a minute.' };
  return { phone };
}

async function trySignIn(provider: string, credentials: Record<string, string>) {
  try {
    await signIn(provider, { ...credentials, redirect: false });
    return true;
  } catch (error) {
    if (error instanceof AuthError && error.type === 'CredentialsSignin') return false;
    throw error;
  }
}

export async function checkCode(state: FormState, form: FormData): Promise<FormState> {
  const phone = text(form, 'phone');
  const code = text(form, 'code').trim();
  if (!(await trySignIn('phone-otp', { phone, code }))) {
    return { ...state, error: 'That code is wrong or has expired. Check it or request a new one.' };
  }
  redirect('/today');
}

export async function staffSignIn(_: FormState, form: FormData): Promise<FormState> {
  const credentials = { email: text(form, 'email'), password: text(form, 'password') };
  if (!(await trySignIn('staff-password', credentials))) {
    return { error: 'Email or password is wrong. After 5 failed tries, wait 15 minutes.' };
  }
  redirect('/admin'); // trainers are sent on to /trainer
}

export async function signOutAction() {
  await signOut({ redirectTo: '/' });
}

export async function completeOnboarding(input: unknown): Promise<{ error: string }> {
  let user;
  try {
    user = await requireRole('MEMBER');
  } catch (error) {
    if (error instanceof AccessError) return { error: error.message };
    throw error;
  }
  const data = onboardingSchema.safeParse(input);
  if (!data.success) return { error: 'Some answers are missing or not valid. Check each step.' };
  await saveOnboarding(getPrisma(), user, data.data);
  redirect('/today');
}
