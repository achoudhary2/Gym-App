import { type PrismaClient, type User, verifyPassword } from '@fitcore/db';

export const MAX_FAILED_LOGINS = 5;
export const LOCK_MS = 15 * 60_000;

/** Email and password sign-in for owners and trainers. Every failure looks the same outside. */
export async function verifyStaffLogin(
  prisma: PrismaClient,
  email: string,
  password: string,
): Promise<User | null> {
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  const eligible =
    user !== null &&
    user.role !== 'MEMBER' &&
    user.status === 'ACTIVE' &&
    (user.loginLockedUntil === null || user.loginLockedUntil <= new Date());
  const valid = await verifyPassword(password, eligible ? user.passwordHash : null);
  if (!eligible) return null;

  if (!valid) {
    const { failedLogins } = await prisma.user.update({
      where: { id: user.id },
      data: { failedLogins: { increment: 1 } },
    });
    if (failedLogins >= MAX_FAILED_LOGINS) {
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLogins: 0, loginLockedUntil: new Date(Date.now() + LOCK_MS) },
      });
    }
    return null;
  }
  return prisma.user.update({
    where: { id: user.id },
    data: { failedLogins: 0, loginLockedUntil: null },
  });
}
