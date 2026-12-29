import { randomBytes } from 'node:crypto';
import { feeStatus, renewedUntil } from '@fitcore/core';
import type { ConsentType, PrismaClient } from '@fitcore/db';
import { localDate, toDbDate } from '@fitcore/shared';
import { isoDay, needsReview } from './member';

export interface Staff {
  id: string;
  gymId: string;
  role: string;
}

/** Trainers see only members assigned to them; the owner sees everyone. */
const visibleTo = (staff: Staff) => ({
  gymId: staff.gymId,
  ...(staff.role === 'OWNER' ? {} : { assignedTrainerId: staff.id }),
});

export async function listMembers(prisma: PrismaClient, staff: Staff) {
  const gym = await prisma.gym.findUniqueOrThrow({ where: { id: staff.gymId } });
  const today = localDate(new Date(), gym.timezone);
  const rows = await prisma.memberProfile.findMany({
    where: visibleTo(staff),
    orderBy: { user: { name: 'asc' } },
    include: {
      user: {
        select: {
          name: true,
          phone: true,
          status: true,
          consents: {
            where: { type: { in: ['WHATSAPP_UTILITY', 'WHATSAPP_MARKETING'] } },
            orderBy: { createdAt: 'desc' },
          },
        },
      },
      messagingPrefs: { select: { pausedUntil: true } },
      outboundMessages: {
        where: { templateName: 'fee_upi_request' },
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { status: true, error: true, updatedAt: true },
      },
      healthScreenings: { orderBy: { createdAt: 'desc' }, take: 1 },
      subscriptions: { orderBy: { endDate: 'desc' }, take: 1, include: { plan: true } },
    },
  });
  const members = rows.map((m) => {
    const sub = m.subscriptions[0];
    const agreed = (type: ConsentType) =>
      m.user.consents.find((c) => c.type === type)?.granted === true;
    return {
      id: m.id,
      name: m.user.name,
      phone: m.user.phone,
      goal: m.goal,
      dietType: m.dietType,
      injuries: m.injuries,
      medicalFlags: m.medicalFlags,
      needsReview: needsReview(m, today),
      isActive: m.user.status === 'ACTIVE',
      hasConsent: agreed('WHATSAPP_UTILITY'),
      wantsOffers: agreed('WHATSAPP_MARKETING'),
      pausedUntil: m.messagingPrefs?.pausedUntil ?? null,
      trainerId: m.assignedTrainerId,
      lastRequest: m.outboundMessages[0] ?? null,
      fee: sub
        ? {
            subscriptionId: sub.id,
            planName: sub.plan.name,
            amountInr: sub.plan.priceInr.toNumber(),
            paidUntil: isoDay(sub.endDate),
            ...feeStatus(isoDay(sub.endDate), today, gym.graceDays),
          }
        : null,
    };
  });
  return { gym, today, members };
}
export type ListedMember = Awaited<ReturnType<typeof listMembers>>['members'][number];

/**
 * Records a fee the owner has seen arrive in the gym's UPI account and extends the membership.
 * paidUntil is the date the owner saw on screen, so pressing the button twice counts once.
 */
export async function recordPayment(
  prisma: PrismaClient,
  owner: Staff,
  subscriptionId: string,
  paidUntil: string,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const sub = await tx.subscription.findFirst({
      where: { id: subscriptionId, gymId: owner.gymId },
      include: { plan: true, gym: true },
    });
    if (!sub) return false;
    const today = localDate(new Date(), sub.gym.timezone);
    const until = renewedUntil(paidUntil, today, sub.plan.durationDays);
    const updated = await tx.subscription.updateMany({
      where: { id: sub.id, endDate: toDbDate(paidUntil) },
      data: { endDate: toDbDate(until), status: 'ACTIVE' },
    });
    if (updated.count === 0) return false;
    // A reminder still waiting to go out would now be wrong.
    await tx.outboundMessage.deleteMany({
      where: { dedupeKey: { startsWith: `fee:${sub.id}:` }, status: 'QUEUED', claimedAt: null },
    });
    await tx.invoice.create({
      data: {
        gymId: sub.gymId,
        subscriptionId: sub.id,
        number: `FC-${today.replaceAll('-', '')}-${randomBytes(4).toString('hex')}`,
        amountInr: sub.plan.priceInr,
        dueDate: toDbDate(paidUntil),
        status: 'PAID',
        payments: {
          create: {
            gymId: sub.gymId,
            provider: 'UPI_MANUAL',
            amountInr: sub.plan.priceInr,
            paidAt: new Date(),
          },
        },
      },
    });
    await tx.auditLog.create({
      data: {
        gymId: sub.gymId,
        actorId: owner.id,
        action: 'fee.marked_paid',
        entity: 'Subscription',
        entityId: sub.id,
        diff: { from: paidUntil, to: until },
      },
    });
    return true;
  });
}

/** Puts a member on a plan. The first fee is due today; marking it paid starts the period. */
export async function startPlan(
  prisma: PrismaClient,
  owner: Staff,
  memberId: string,
  planId: string,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "MemberProfile" WHERE id = ${memberId} FOR UPDATE`;
    const [member, plan, existing] = await Promise.all([
      tx.memberProfile.findFirst({
        where: { id: memberId, gymId: owner.gymId },
        include: { gym: true },
      }),
      tx.membershipPlan.findFirst({ where: { id: planId, gymId: owner.gymId, isActive: true } }),
      tx.subscription.count({ where: { memberId } }),
    ]);
    if (!member || !plan || existing > 0) return false;
    const today = toDbDate(localDate(new Date(), member.gym.timezone));
    await tx.subscription.create({
      data: {
        gymId: owner.gymId,
        memberId,
        planId,
        startDate: today,
        endDate: today,
        status: 'DUE',
      },
    });
    return true;
  });
}

/** Records that staff checked a member's health answers, which releases the plan. */
export async function clearHealth(
  prisma: PrismaClient,
  staff: Staff,
  memberId: string,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const member = await tx.memberProfile.findFirst({
      where: { id: memberId, ...visibleTo(staff) },
      include: { healthScreenings: { orderBy: { createdAt: 'desc' }, take: 1 } },
    });
    if (!member) return false;
    const cleared = { clearedAt: new Date(), reviewedById: staff.id };
    const screening = member.healthScreenings[0];
    if (screening) {
      await tx.healthScreening.update({ where: { id: screening.id }, data: cleared });
    } else {
      await tx.healthScreening.create({
        data: {
          gymId: member.gymId,
          memberId,
          parqAnswers: Object.fromEntries(member.medicalFlags.map((f) => [f, true])),
          needsDoctorClearance: member.medicalFlags.length > 0,
          ...cleared,
        },
      });
    }
    await tx.auditLog.create({
      data: {
        gymId: member.gymId,
        actorId: staff.id,
        action: 'health.cleared',
        entity: 'MemberProfile',
        entityId: memberId,
      },
    });
    return true;
  });
}
