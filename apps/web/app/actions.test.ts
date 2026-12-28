import { beforeEach, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  requestOtp: vi.fn(),
  requireRole: vi.fn(),
  saveOnboarding: vi.fn(),
  signIn: vi.fn(),
}));
vi.mock('@fitcore/db', () => ({ getPrisma: () => ({}) }));
vi.mock('@fitcore/messaging', () => ({ createOtpSender: () => ({}) }));
vi.mock('next-auth', () => ({
  AuthError: class extends Error {
    type = 'CredentialsSignin';
  },
}));
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));
vi.mock('@/lib/auth', () => ({ signIn: m.signIn, signOut: vi.fn() }));
vi.mock('@/lib/otp', () => ({ requestOtp: m.requestOtp }));
vi.mock('@/lib/save-onboarding', () => ({ saveOnboarding: m.saveOnboarding }));
vi.mock('@/lib/require-role', () => ({
  requireRole: m.requireRole,
  AccessError: class extends Error {},
}));

import { AuthError } from 'next-auth';
import { AccessError } from '@/lib/require-role';
import { checkCode, completeOnboarding, sendCode, staffSignIn } from './actions';

const form = (values: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) f.set(k, v);
  return f;
};
beforeEach(() => vi.resetAllMocks());

it('validates the number before sending anything', async () => {
  expect((await sendCode({}, form({ phone: '123' }))).error).toMatch(/10-digit/);
  expect(m.requestOtp).not.toHaveBeenCalled();
});

it('moves on only when a code was sent', async () => {
  m.requestOtp.mockResolvedValueOnce('sent').mockResolvedValueOnce('rate_limited');
  expect(await sendCode({}, form({ phone: '9876543210' }))).toEqual({ phone: '+919876543210' });
  const limited = await sendCode({}, form({ phone: '9876543210' }));
  expect(limited.error).toMatch(/Too many/);
  expect(limited.phone).toBeUndefined();
});

it('reports wrong credentials but does not hide other failures', async () => {
  m.signIn.mockRejectedValueOnce(new AuthError());
  expect((await checkCode({}, form({ phone: 'x', code: '1' }))).error).toMatch(
    /wrong or has expired/,
  );
  m.signIn.mockRejectedValueOnce(new Error('database down'));
  await expect(staffSignIn({}, form({}))).rejects.toThrow('database down');
  m.signIn.mockResolvedValueOnce(undefined);
  await expect(checkCode({}, form({}))).rejects.toThrow('redirect:/today');
});

it('saves nothing without the right role or with bad answers', async () => {
  m.requireRole.mockRejectedValueOnce(new AccessError(403));
  expect(await completeOnboarding({})).toHaveProperty('error');
  m.requireRole.mockResolvedValueOnce({ id: 'u', gymId: 'g' });
  expect((await completeOnboarding({ basics: {} })).error).toMatch(/missing/);
  expect(m.saveOnboarding).not.toHaveBeenCalled();
});
