import { hashPassword, type PrismaClient, verifyPassword } from '@fitcore/db';
import { normalizeIndianMobile } from '@fitcore/shared';
import { z } from 'zod';
import type { Staff } from './fees';
import type { ActionResult } from './guarded';

const name = z.string().trim().min(2, 'Enter a name').max(80, 'That name is too long');
const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address').max(200));
const password = z.string().min(10, 'Use at least 10 characters for the password').max(200);
const taken = 'That name, email or phone number is already in use';

export const gymSchema = z.object({ name });
export const planSchema = z.object({
  id: z.string(),
  name,
  priceInr: z.coerce
    .number('Enter a price')
    .positive('Enter a price')
    .max(1_000_000)
    .multipleOf(0.01, 'Use at most two decimals'),
  durationDays: z.coerce.number('Enter the days').int().min(1, 'Enter the days').max(1100),
  includesPT: z.boolean(),
  isActive: z.boolean(),
});
export const trainerSchema = z.object({
  name,
  email,
  phone: z.string().transform((value, ctx) => {
    const phone = normalizeIndianMobile(value);
    if (!phone) ctx.addIssue({ code: 'custom', message: 'Enter a 10-digit Indian mobile number' });
    return phone ?? z.NEVER;
  }),
  password,
});
export const loginSchema = z.object({
  name,
  email,
  current: z.string().min(1, 'Enter your current password').max(200),
  password: z.union([z.literal(''), password]),
});

const isDuplicate = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';

/** Makes a change and its audit entry together, and explains a name or email already in use. */
async function change(
  prisma: PrismaClient,
  owner: Staff,
  action: string,
  entity: string,
  run: (tx: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0]) => Promise<string | null>,
): Promise<ActionResult> {
  try {
    return await prisma.$transaction(async (tx) => {
      const entityId = await run(tx);
      if (!entityId) return { error: 'This item no longer exists.' };
      await tx.auditLog.create({
        data: { gymId: owner.gymId, actorId: owner.id, action, entity, entityId },
      });
      return { done: 'Saved' };
    });
  } catch (error) {
    if (isDuplicate(error)) return { error: taken };
    throw error;
  }
}

export const saveGym = (prisma: PrismaClient, owner: Staff, data: z.infer<typeof gymSchema>) =>
  change(
    prisma,
    owner,
    'gym.renamed',
    'Gym',
    async (tx) => (await tx.gym.update({ where: { id: owner.gymId }, data })).id,
  );

/** Prices are used for the next fee of members already on the plan. */
export const savePlan = (
  prisma: PrismaClient,
  owner: Staff,
  { id, ...data }: z.infer<typeof planSchema>,
) =>
  change(prisma, owner, 'plan.saved', 'MembershipPlan', async (tx) => {
    if (!id) {
      const sortOrder = await tx.membershipPlan.count({ where: { gymId: owner.gymId } });
      return (await tx.membershipPlan.create({ data: { ...data, gymId: owner.gymId, sortOrder } }))
        .id;
    }
    const { count } = await tx.membershipPlan.updateMany({
      where: { id, gymId: owner.gymId },
      data,
    });
    return count ? id : null;
  });

export async function addTrainer(
  prisma: PrismaClient,
  owner: Staff,
  { password, ...data }: z.infer<typeof trainerSchema>,
) {
  const passwordHash = await hashPassword(password);
  return change(
    prisma,
    owner,
    'trainer.added',
    'User',
    async (tx) =>
      (
        await tx.user.create({
          data: { ...data, passwordHash, role: 'TRAINER', gymId: owner.gymId },
        })
      ).id,
  );
}

/** Trainers who leave can no longer sign in, and their members become unassigned. */
export const removeTrainer = (prisma: PrismaClient, owner: Staff, id: string) =>
  change(prisma, owner, 'trainer.disabled', 'User', async (tx) => {
    const { count } = await tx.user.updateMany({
      where: { id, gymId: owner.gymId, role: 'TRAINER' },
      data: { status: 'DISABLED' },
    });
    if (count === 0) return null;
    await tx.memberProfile.updateMany({
      where: { assignedTrainerId: id, gymId: owner.gymId },
      data: { assignedTrainerId: null },
    });
    return id;
  });

export const assignTrainer = (
  prisma: PrismaClient,
  owner: Staff,
  memberId: string,
  trainerId: string,
) =>
  change(prisma, owner, 'member.trainer_changed', 'MemberProfile', async (tx) => {
    const trainer =
      trainerId &&
      (await tx.user.findFirst({
        where: { id: trainerId, gymId: owner.gymId, role: 'TRAINER', status: 'ACTIVE' },
      }));
    if (trainer === null) return null;
    const { count } = await tx.memberProfile.updateMany({
      where: { id: memberId, gymId: owner.gymId },
      data: { assignedTrainerId: trainerId || null },
    });
    return count ? memberId : null;
  });

export async function saveOwnLogin(
  prisma: PrismaClient,
  owner: Staff,
  data: z.infer<typeof loginSchema>,
): Promise<ActionResult> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: owner.id } });
  if (!(await verifyPassword(data.current, user.passwordHash))) {
    return { error: 'Your current password is wrong' };
  }
  const passwordHash = data.password ? await hashPassword(data.password) : undefined;
  return change(
    prisma,
    owner,
    'owner.login_changed',
    'User',
    async (tx) =>
      (
        await tx.user.update({
          where: { id: owner.id },
          data: { name: data.name, email: data.email, passwordHash },
        })
      ).id,
  );
}

/** Only the invented people from the seed. Their ids are fixed, so real people never match. */
const demoPeople = {
  OR: [{ id: { startsWith: 'seed-user-' } }, { id: { startsWith: 'seed-trainer-' } }],
};
export const countDemoPeople = (prisma: PrismaClient, gymId: string) =>
  prisma.user.count({ where: { gymId, ...demoPeople } });

export const removeDemoPeople = (prisma: PrismaClient, owner: Staff) =>
  change(prisma, owner, 'demo.removed', 'Gym', async (tx) => {
    const subscription = { gymId: owner.gymId, member: { user: demoPeople } };
    await tx.payment.deleteMany({ where: { invoice: { subscription } } });
    await tx.invoice.deleteMany({ where: { subscription } });
    await tx.subscription.deleteMany({ where: subscription });
    await tx.memberProfile.updateMany({
      where: { gymId: owner.gymId, assignedTrainerId: { startsWith: 'seed-trainer-' } },
      data: { assignedTrainerId: null },
    });
    await tx.user.deleteMany({ where: { gymId: owner.gymId, ...demoPeople } });
    return owner.gymId;
  });
