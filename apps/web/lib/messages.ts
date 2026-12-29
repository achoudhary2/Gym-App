import { reminderStep } from '@fitcore/core';
import type { AnnouncementKind, Audience, Gym, PrismaClient } from '@fitcore/db';
import {
  announcement,
  blockedReason,
  canSendAutomatically,
  feeRequest,
  localTime,
  mustWait,
  type Outgoing,
  outgoingSchema,
  sendTemplate,
  WhatsAppRefused,
} from '@fitcore/messaging';
import { localDate } from '@fitcore/shared';
import { type ListedMember, listMembers, type Staff } from './fees';
import { shortDate } from './labels';

const DAY_MS = 24 * 60 * 60_000;
const STUCK_MS = 10 * 60_000;
type Send = (phone: string, message: Outgoing) => Promise<string>;

/** Splits the chosen members into those who can get the message and those who cannot, and why. */
export function recipientsFor(
  members: ListedMember[],
  kind: AnnouncementKind,
  audience: Audience,
  now = new Date(),
) {
  const chosen = members.filter(
    (m) => m.isActive && (audience === 'ALL' || (m.fee && m.fee.status !== 'PAID')),
  );
  const checked = chosen.map((member) => ({
    member,
    reason: blockedReason(
      { ...member, hasConsent: kind === 'OFFER' ? member.wantsOffers : member.hasConsent },
      now,
    ),
  }));
  return {
    ready: checked.filter((c) => !c.reason).map((c) => c.member),
    blocked: checked.flatMap(({ member, reason }) => (reason ? [{ member, reason }] : [])),
  };
}

/** Saves an announcement and one message per member. The same id twice counts once. */
export async function createAnnouncement(
  prisma: PrismaClient,
  owner: Staff,
  input: { id: string; kind: AnnouncementKind; audience: Audience; message: string },
  byHand: boolean,
): Promise<number> {
  const { gym, members } = await listMembers(prisma, owner);
  const { ready } = recipientsFor(members, input.kind, input.audience);
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.announcement.createMany({
      data: { ...input, gymId: gym.id, createdById: owner.id },
      skipDuplicates: true,
    });
    if (count === 0) return 0;
    const created = await tx.outboundMessage.createMany({
      data: ready.map((m) => {
        const outgoing = announcement(input.kind, m.name, gym.name, input.message);
        return {
          gymId: gym.id,
          memberId: m.id,
          announcementId: input.id,
          dedupeKey: `announcement:${input.id}:${m.id}`,
          sendByHand: byHand,
          templateName: outgoing.template,
          category: input.kind === 'OFFER' ? ('MARKETING' as const) : ('UTILITY' as const),
          payload: outgoing,
        };
      }),
    });
    return created.count;
  });
}

function feeMessage(gym: Gym, m: ListedMember) {
  if (!gym.upiId || !m.fee || !m.isActive || blockedReason(m, new Date())) return null;
  const outgoing = feeRequest({
    gymName: gym.name,
    upiId: gym.upiId,
    amountInr: m.fee.amountInr,
    name: m.name,
    planName: m.fee.planName,
    dueDate: shortDate(m.fee.paidUntil),
  });
  return {
    gymId: gym.id,
    memberId: m.id,
    templateName: outgoing.template,
    category: 'UTILITY' as const,
    payload: outgoing,
  };
}

/** One fee request that the owner asked for. At most one a day for the same fee. */
export async function queueFeeRequest(prisma: PrismaClient, owner: Staff, memberId: string) {
  const { gym, today, members } = await listMembers(prisma, owner);
  const member = members.find((m) => m.id === memberId);
  const message = member && feeMessage(gym, member);
  if (!message || !member.fee || member.fee.status === 'PAID') return false;
  const { count } = await prisma.outboundMessage.createMany({
    data: {
      ...message,
      dedupeKey: `fee:${member.fee.subscriptionId}:${member.fee.paidUntil}:asked:${today}`,
    },
    skipDuplicates: true,
  });
  return count > 0;
}

/** Automatic fee reminders. Each step is created once per fee, however often this runs. */
export async function queueFeeReminders(prisma: PrismaClient, gymId: string): Promise<number> {
  const { gym, members } = await listMembers(prisma, { id: 'system', gymId, role: 'OWNER' });
  if (!gym.autoFeeReminders) return 0;
  const data = members.flatMap((m) => {
    const step = m.fee && reminderStep(m.fee.daysLeft);
    const message = step && feeMessage(gym, m);
    return message && m.fee
      ? [{ ...message, dedupeKey: `fee:${m.fee.subscriptionId}:${m.fee.paidUntil}:${step}` }]
      : [];
  });
  return (await prisma.outboundMessage.createMany({ data, skipDuplicates: true })).count;
}

/**
 * Sends waiting messages. Each is claimed first, so two runs at once never send it twice. When the
 * result is unknown (a crash or timeout) it is marked failed and not tried again.
 */
export async function deliverQueued(
  prisma: PrismaClient,
  send: Send = sendTemplate,
  now = new Date(),
) {
  const waiting = { status: 'QUEUED', sendByHand: false } as const;
  await prisma.outboundMessage.updateMany({
    where: { ...waiting, claimedAt: { lt: new Date(now.getTime() - STUCK_MS) } },
    data: { status: 'FAILED', error: 'Stopped while sending. It may have arrived.' },
  });
  await prisma.outboundMessage.updateMany({
    where: { ...waiting, claimedAt: null, createdAt: { lt: new Date(now.getTime() - DAY_MS) } },
    data: { status: 'FAILED', error: 'Waited more than a day, so it was not sent.' },
  });
  const messages = await prisma.outboundMessage.findMany({
    where: { ...waiting, claimedAt: null },
    orderBy: { createdAt: 'asc' },
    take: 500,
    select: { id: true },
  });
  for (const { id } of messages) await deliverOne(prisma, send, id, now);
}

async function deliverOne(prisma: PrismaClient, send: Send, id: string, now: Date) {
  const message = await prisma.outboundMessage.findUnique({
    where: { id },
    include: {
      gym: { select: { timezone: true } },
      member: {
        include: {
          messagingPrefs: true,
          user: {
            include: {
              consents: {
                where: { type: { in: ['WHATSAPP_UTILITY', 'WHATSAPP_MARKETING'] } },
                orderBy: { createdAt: 'desc' },
              },
            },
          },
          outboundMessages: {
            where: {
              claimedAt: { gt: new Date(now.getTime() - DAY_MS) },
              status: { not: 'FAILED' },
            },
            select: { claimedAt: true },
          },
        },
      },
    },
  });
  if (!message) return;
  const { member, gym } = message;
  const finish = (data: { status: 'SENT' | 'FAILED'; error?: string; waMessageId?: string }) =>
    prisma.outboundMessage.updateMany({ where: { id }, data });

  // Checked again here: the member may have changed their mind since the message was written.
  const needed = message.category === 'MARKETING' ? 'WHATSAPP_MARKETING' : 'WHATSAPP_UTILITY';
  const reason = blockedReason(
    {
      phone: member.user.phone,
      hasConsent: member.user.consents.find((c) => c.type === needed)?.granted === true,
      pausedUntil: member.messagingPrefs?.pausedUntil,
    },
    now,
  );
  if (reason) return finish({ status: 'FAILED', error: reason });

  const today = localDate(now, gym.timezone);
  const sentToday = member.outboundMessages.filter(
    (m) => m.claimedAt && localDate(m.claimedAt, gym.timezone) === today,
  ).length;
  if (mustWait(localTime(now, gym.timezone), sentToday, member.messagingPrefs)) return;

  const claimed = await prisma.outboundMessage.updateMany({
    where: { id, status: 'QUEUED', claimedAt: null },
    data: { claimedAt: now },
  });
  if (claimed.count === 0) return;
  try {
    const waMessageId = await send(member.user.phone, outgoingSchema.parse(message.payload));
    await finish({ status: 'SENT', waMessageId });
  } catch (error) {
    const known = error instanceof WhatsAppRefused;
    await finish({
      status: 'FAILED',
      error: known ? error.message : 'No clear answer from WhatsApp. It may have arrived.',
    });
  }
}

/** The owner opened this message in their own WhatsApp. */
export const markOpened = (prisma: PrismaClient, owner: Staff, id: string) =>
  prisma.outboundMessage.updateMany({
    where: { id, gymId: owner.gymId, sendByHand: true, status: 'QUEUED' },
    data: { status: 'SENT' },
  });

/** Runs every few minutes while the app is on. Does nothing until WhatsApp is connected. */
export async function runMessages(prisma: PrismaClient) {
  if (!canSendAutomatically()) return;
  const gyms = await prisma.gym.findMany({ where: { autoFeeReminders: true } });
  for (const { id } of gyms) await queueFeeReminders(prisma, id);
  await deliverQueued(prisma);
}

/** Gym news for everyone, shown in the app for a week. It also reaches people without WhatsApp. */
export const recentNews = (prisma: PrismaClient, gymId: string, now = new Date()) =>
  prisma.announcement.findMany({
    where: {
      gymId,
      kind: 'NEWS',
      audience: 'ALL',
      createdAt: { gt: new Date(now.getTime() - 7 * DAY_MS) },
    },
    orderBy: { createdAt: 'desc' },
    take: 3,
  });
