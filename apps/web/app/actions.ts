'use server';

import { getPrisma } from '@fitcore/db';
import { createOtpSender, showsCodeOnScreen, UPI_ID } from '@fitcore/messaging';
import {
  normalizeIndianMobile,
  onboardingSchema,
  type OnboardingStep,
  onboardingSteps,
} from '@fitcore/shared';
import { AuthError } from 'next-auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { signIn, signOut } from '@/lib/auth';
import { clearHealth, recordPayment, startPlan } from '@/lib/fees';
import { requestOtp } from '@/lib/otp';
import { AccessError, requireRole } from '@/lib/require-role';
import { saveOnboarding } from '@/lib/save-onboarding';
import { type Section, saveSection } from '@/lib/save-section';

export interface FormState {
  error?: string;
  /** Set once a code has been sent, which moves the form to its second step. */
  phone?: string;
  /** The code itself, only while developing on this machine. */
  devCode?: string;
}

const text = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
};

export async function sendCode(_: FormState, form: FormData): Promise<FormState> {
  const phone = normalizeIndianMobile(text(form, 'phone'));
  if (!phone) return { error: 'Enter a 10-digit Indian mobile number' };
  const sender = createOtpSender();
  const onScreen = showsCodeOnScreen();
  let devCode: string | undefined;
  const result = await requestOtp(
    getPrisma(),
    {
      async send(to, code) {
        await sender.send(to, code);
        if (onScreen) devCode = code;
      },
    },
    phone,
    onScreen ? 100 : undefined, // nothing is really sent, so testing needs no tight limit
  );
  if (result === 'rate_limited')
    return { error: 'Too many codes requested. Try again in an hour.' };
  if (result === 'failed') return { error: 'We could not send the code. Try again in a minute.' };
  return devCode ? { phone, devCode } : { phone };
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

type ActionResult = { error?: string };

/** Runs a change for signed-in staff or members, turning access problems into a message. */
async function guarded(
  roles: Parameters<typeof requireRole>,
  run: (user: Awaited<ReturnType<typeof requireRole>>) => Promise<ActionResult>,
): Promise<ActionResult> {
  try {
    return await run(await requireRole(...roles));
  } catch (error) {
    if (error instanceof AccessError) return { error: error.message };
    throw error;
  }
}

export async function updateSection(step: unknown, input: unknown): Promise<ActionResult> {
  return guarded(['MEMBER'], async (user) => {
    if (typeof step !== 'string' || !Object.hasOwn(onboardingSteps, step)) {
      return { error: 'Unknown section' };
    }
    const key = step as OnboardingStep;
    const data = onboardingSteps[key].safeParse(input);
    if (!data.success) return { error: 'Some answers are missing or not valid.' };
    await saveSection(getPrisma(), user, { step: key, data: data.data } as Section);
    revalidatePath('/', 'layout');
    return {};
  });
}

export async function allowAssistant(): Promise<void> {
  const user = await requireRole('MEMBER');
  await getPrisma().consent.create({
    data: {
      gymId: user.gymId,
      userId: user.id,
      type: 'AI_COACH',
      granted: true,
      grantedAt: new Date(),
      source: 'assistant page',
    },
  });
  revalidatePath('/assistant');
}

export async function saveUpiId(_: ActionResult, form: FormData): Promise<ActionResult> {
  return guarded(['OWNER'], async (user) => {
    const upiId = text(form, 'upiId').trim();
    if (!UPI_ID.test(upiId)) return { error: 'Enter a UPI ID such as name@bank' };
    const prisma = getPrisma();
    const gym = await prisma.gym.findUniqueOrThrow({ where: { id: user.gymId } });
    await prisma.gym.update({ where: { id: gym.id }, data: { upiId } });
    await prisma.auditLog.create({
      data: {
        gymId: gym.id,
        actorId: user.id,
        action: 'gym.upi_changed',
        entity: 'Gym',
        entityId: gym.id,
        diff: { from: gym.upiId, to: upiId },
      },
    });
    revalidatePath('/admin');
    return {};
  });
}

export async function markPaid(_: ActionResult, form: FormData): Promise<ActionResult> {
  return guarded(['OWNER'], async (user) => {
    const paidUntil = z.iso.date().safeParse(text(form, 'paidUntil'));
    const saved =
      paidUntil.success &&
      (await recordPayment(getPrisma(), user, text(form, 'subscriptionId'), paidUntil.data));
    revalidatePath('/admin');
    return saved ? {} : { error: 'This fee was already updated.' };
  });
}

export async function assignPlan(_: ActionResult, form: FormData): Promise<ActionResult> {
  return guarded(['OWNER'], async (user) => {
    const saved = await startPlan(getPrisma(), user, text(form, 'memberId'), text(form, 'planId'));
    revalidatePath('/admin');
    return saved ? {} : { error: 'Choose a plan for this member.' };
  });
}

export async function markHealthChecked(_: ActionResult, form: FormData): Promise<ActionResult> {
  return guarded(['OWNER', 'TRAINER'], async (user) => {
    const saved = await clearHealth(getPrisma(), user, text(form, 'memberId'));
    revalidatePath('/', 'layout');
    return saved ? {} : { error: 'You cannot update this member.' };
  });
}
