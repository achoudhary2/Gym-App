import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import type { PrismaClient, User } from '@fitcore/db';
import type { OtpSender } from '@fitcore/messaging';

export const OTP_TTL_MS = 5 * 60_000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_MAX_PER_HOUR = 5;
const HOUR_MS = 60 * 60_000;

export type OtpRequestResult = 'sent' | 'rate_limited' | 'failed';

/** Keyed hash, so a leaked table cannot be turned back into codes without AUTH_SECRET. */
export function hashOtp(phone: string, code: string, secret = process.env.AUTH_SECRET): string {
  if (!secret) throw new Error('AUTH_SECRET is not set');
  return createHmac('sha256', secret).update(`otp:${phone}:${code}`).digest('hex');
}

/** v1 serves one gym; choosing a branch comes with multi-branch support. */
async function currentGymId(prisma: PrismaClient) {
  const gym = await prisma.gym.findFirstOrThrow({
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });
  return gym.id;
}

const mayUseOtp = (user: Pick<User, 'role' | 'status'> | null) =>
  !user || (user.role === 'MEMBER' && user.status !== 'DISABLED');

export async function requestOtp(
  prisma: PrismaClient,
  sender: OtpSender,
  phone: string,
  maxPerHour = OTP_MAX_PER_HOUR,
): Promise<OtpRequestResult> {
  const gymId = await currentGymId(prisma);
  const code = randomInt(0, 1_000_000).toString().padStart(6, '0');

  const challenge = await prisma.$transaction(async (tx) => {
    // Serialise requests for one number, so parallel requests cannot pass the limit together.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${phone}, 0))`;
    const recent = await tx.otpChallenge.count({
      where: { phone, createdAt: { gt: new Date(Date.now() - HOUR_MS) } },
    });
    if (recent >= maxPerHour) return null;
    return tx.otpChallenge.create({
      data: {
        gymId,
        phone,
        codeHash: hashOtp(phone, code),
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
      },
    });
  });
  if (!challenge) return 'rate_limited';

  // Staff and disabled accounts get the same answer but no code, so nothing about them leaks.
  const user = await prisma.user.findUnique({ where: { phone } });
  if (!mayUseOtp(user)) return 'sent';

  try {
    await sender.send(phone, code);
    return 'sent';
  } catch (error) {
    console.error('[otp] delivery failed:', error instanceof Error ? error.message : error);
    return 'failed';
  }
}

/** Checks a code and returns the member, creating the account on first sign-in. */
export async function verifyOtp(
  prisma: PrismaClient,
  phone: string,
  code: string,
): Promise<User | null> {
  const challenge = await prisma.otpChallenge.findFirst({
    where: { phone },
    orderBy: { createdAt: 'desc' },
  });
  if (!challenge) return null;

  // Count the attempt before comparing, so parallel guesses cannot exceed the limit.
  const open = { id: challenge.id, consumedAt: null, expiresAt: { gt: new Date() } };
  const counted = await prisma.otpChallenge.updateMany({
    where: { ...open, attempts: { lt: OTP_MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (counted.count === 0) return null;
  const actual = Buffer.from(hashOtp(phone, code), 'hex');
  if (!timingSafeEqual(actual, Buffer.from(challenge.codeHash, 'hex'))) return null;

  const consumed = await prisma.otpChallenge.updateMany({
    where: open,
    data: { consumedAt: new Date() },
  });
  if (consumed.count === 0) return null;

  const user = await prisma.user.upsert({
    where: { phone },
    update: {},
    create: { gymId: challenge.gymId, phone, name: '', role: 'MEMBER' },
  });
  return mayUseOtp(user) ? user : null;
}
