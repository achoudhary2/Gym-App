import { beforeEach, describe, expect, it, vi } from 'vitest';

const { auth, findUnique, redirect } = vi.hoisted(() => ({
  auth: vi.fn(),
  findUnique: vi.fn(),
  redirect: vi.fn((to: string) => {
    throw new Error(`redirect:${to}`);
  }),
}));
vi.mock('./auth', () => ({ auth }));
vi.mock('@fitcore/db', () => ({ getPrisma: () => ({ user: { findUnique } }) }));
vi.mock('next/navigation', () => ({ redirect }));

import { requirePageRole, requireRole } from './require-role';

const signedInAs = (role: string, status = 'ACTIVE') => {
  auth.mockResolvedValue({ user: { id: 'u1' } });
  findUnique.mockResolvedValue({ id: 'u1', gymId: 'g1', role, status });
};
beforeEach(() => vi.clearAllMocks());

describe('requireRole', () => {
  it('returns the user when the role matches', async () => {
    signedInAs('TRAINER');
    await expect(requireRole('OWNER', 'TRAINER')).resolves.toMatchObject({ id: 'u1' });
  });
  it.each([
    ['MEMBER', 'OWNER'],
    ['MEMBER', 'TRAINER'],
    ['TRAINER', 'OWNER'],
    ['TRAINER', 'MEMBER'],
    ['OWNER', 'MEMBER'],
  ] as const)('stops a %s from doing what only a %s may', async (actual, needed) => {
    signedInAs(actual);
    await expect(requireRole(needed)).rejects.toMatchObject({ status: 403 });
  });
  it('treats no session, deleted users and disabled users as signed out', async () => {
    auth.mockResolvedValue(null);
    await expect(requireRole('OWNER')).rejects.toMatchObject({ status: 401 });
    expect(findUnique).not.toHaveBeenCalled();

    auth.mockResolvedValue({ user: { id: 'gone' } });
    findUnique.mockResolvedValue(null);
    await expect(requireRole('OWNER')).rejects.toMatchObject({ status: 401 });

    signedInAs('OWNER', 'DISABLED');
    await expect(requireRole('OWNER')).rejects.toMatchObject({ status: 401 });
  });
});

describe('requirePageRole', () => {
  it('sends signed-out people to the right sign-in page', async () => {
    auth.mockResolvedValue(null);
    await expect(requirePageRole('MEMBER')).rejects.toThrow('redirect:/login');
    await expect(requirePageRole('OWNER')).rejects.toThrow('redirect:/staff-login');
  });
  it('sends people with another role to their own home', async () => {
    signedInAs('MEMBER');
    await expect(requirePageRole('OWNER')).rejects.toThrow('redirect:/today');
  });
});
