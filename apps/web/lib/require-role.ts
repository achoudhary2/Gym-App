import { getPrisma, type Role } from '@fitcore/db';
import { redirect } from 'next/navigation';
import { auth } from './auth';

export class AccessError extends Error {
  constructor(readonly status: 401 | 403) {
    super(status === 401 ? 'Sign in first' : 'You do not have access to this');
    this.name = 'AccessError';
  }
}

export const homeFor = (role: Role) =>
  ({ OWNER: '/admin', TRAINER: '/trainer', MEMBER: '/today' })[role];

/** The signed-in user, or null. Disabled and deleted users count as signed out. */
export async function getCurrentUser() {
  const id = (await auth())?.user?.id;
  if (!id) return null;
  const user = await getPrisma().user.findUnique({
    where: { id },
    select: { id: true, gymId: true, name: true, role: true, status: true, phone: true },
  });
  return user && user.status !== 'DISABLED' ? user : null;
}

/** Call first in every API route and server action. Throws AccessError when not allowed. */
export async function requireRole(...roles: [Role, ...Role[]]) {
  const user = await getCurrentUser();
  if (!user) throw new AccessError(401);
  if (!roles.includes(user.role)) throw new AccessError(403);
  return user;
}

/** requireRole for pages and layouts: sends people to sign-in or to their own home instead. */
export async function requirePageRole(...roles: [Role, ...Role[]]) {
  try {
    return await requireRole(...roles);
  } catch (error) {
    if (!(error instanceof AccessError)) throw error;
    if (error.status === 401) redirect(roles.includes('MEMBER') ? '/login' : '/staff-login');
    const user = await getCurrentUser();
    redirect(user ? homeFor(user.role) : '/login');
  }
}
