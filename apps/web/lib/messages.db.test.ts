import { randomUUID } from 'node:crypto';
import { createPrisma } from '@fitcore/db';
import { WhatsAppRefused } from '@fitcore/messaging';
import { addDays, localDate, toDbDate } from '@fitcore/shared';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { recordPayment } from './fees';
import {
  createAnnouncement,
  deliverQueued,
  markOpened,
  queueFeeReminders,
  queueFeeRequest,
} from './messages';

const prisma = createPrisma();
const gymId = 'messages-gym'; // its own gym, so other tests are not disturbed
const owner = { id: 'messages-owner', gymId, role: 'OWNER' };
const NOON = new Date(`${localDate(new Date())}T06:30:00Z`); // 12:00 in India
const NIGHT = new Date(`${localDate(new Date())}T17:00:00Z`); // 22:30 in India
const today = localDate(NOON);
const send = vi.fn();

async function addMember(key: string, phone: string, offers: boolean, endsIn: number) {
  await prisma.user.create({
    data: {
      id: `messages-user-${key}`,
      gymId,
      phone,
      name: key,
      role: 'MEMBER',
      consents: {
        create: [
          { gymId, type: 'WHATSAPP_UTILITY', granted: true, source: 'test' },
          { gymId, type: 'WHATSAPP_MARKETING', granted: offers, source: 'test' },
        ],
      },
      profile: {
        create: {
          id: `messages-member-${key}`,
          gymId,
          dob: toDbDate('1996-04-12'),
          sex: 'MALE',
          heightCm: 170,
          startWeightKg: 70,
          goal: 'GENERAL',
          activityLevel: 'LIGHT',
          experience: 'BEGINNER',
          dietType: 'VEG',
          subscriptions: {
            create: {
              id: `messages-sub-${key}`,
              gymId,
              planId: 'messages-plan',
              startDate: toDbDate(addDays(today, endsIn - 30)),
              endDate: toDbDate(addDays(today, endsIn)),
              status: 'ACTIVE',
            },
          },
        },
      },
    },
  });
}

beforeAll(async () => {
  const [row] = await prisma.$queryRaw<{ db: string }[]>`SELECT current_database() AS db`;
  if (row?.db !== 'fitcore_e2e') throw new Error('These tests only run on fitcore_e2e');
  await prisma.gym.create({
    data: { id: gymId, name: 'Iron House', upiId: 'gym@bank', autoFeeReminders: true },
  });
  await prisma.user.create({
    data: { id: owner.id, gymId, phone: '+917000088000', name: 'Owner', role: 'OWNER' },
  });
  await prisma.membershipPlan.create({
    data: { id: 'messages-plan', gymId, name: 'Monthly', durationDays: 30, priceInr: 1500 },
  });
  await addMember('asha', '+917000088001', true, 3);
  await addMember('ravi', '+917000088002', false, 25);
  await addMember('fake', '+910000088003', true, 3); // not a real mobile number
});
beforeEach(async () => {
  await prisma.outboundMessage.deleteMany({ where: { gymId } });
  let n = 0;
  send.mockReset().mockImplementation(async () => `wamid.${Date.now()}.${n++}`);
});
afterAll(async () => {
  await prisma.$disconnect();
});

const news = (over = {}) => ({
  id: randomUUID(),
  kind: 'NEWS' as const,
  audience: 'ALL' as const,
  message: 'Closed tomorrow',
  ...over,
});
const statuses = async () =>
  (await prisma.outboundMessage.findMany({ where: { gymId } })).map((m) => m.status);

it('sends an announcement once to each member who agreed, even with two runs at once', async () => {
  const input = news();
  expect(await createAnnouncement(prisma, owner, input, false)).toBe(2);
  expect(await createAnnouncement(prisma, owner, input, false)).toBe(0);
  await Promise.all([deliverQueued(prisma, send, NOON), deliverQueued(prisma, send, NOON)]);
  expect(send.mock.calls.map((c) => c[0]).sort()).toEqual(['+917000088001', '+917000088002']);
  expect(await statuses()).toEqual(['SENT', 'SENT']);
});

it('sends offers only to members who want offers, and fee news only to those who owe', async () => {
  expect(await createAnnouncement(prisma, owner, news({ kind: 'OFFER' }), false)).toBe(1);
  expect(await createAnnouncement(prisma, owner, news({ audience: 'FEE_DUE' }), false)).toBe(1);
});

it('waits at night and sends at most three messages a day', async () => {
  for (let i = 0; i < 4; i++) {
    await createAnnouncement(prisma, owner, news({ audience: 'FEE_DUE' }), false);
  }
  await deliverQueued(prisma, send, NIGHT);
  expect(send).not.toHaveBeenCalled();
  await deliverQueued(prisma, send, NOON);
  expect(send).toHaveBeenCalledTimes(3);
});

it('does not send to someone who said no after the message was written', async () => {
  await createAnnouncement(prisma, owner, news({ kind: 'OFFER' }), false);
  const consent = await prisma.consent.create({
    data: {
      gymId,
      userId: 'messages-user-asha',
      type: 'WHATSAPP_MARKETING',
      granted: false,
      source: 'test',
    },
  });
  await deliverQueued(prisma, send, NOON);
  expect(send).not.toHaveBeenCalled();
  expect(await statuses()).toEqual(['FAILED']);
  await prisma.consent.delete({ where: { id: consent.id } });
});

it('records failures and does not try them again', async () => {
  await createAnnouncement(prisma, owner, news(), false);
  send
    .mockRejectedValueOnce(new WhatsAppRefused('WhatsApp refused it (error 131026)'))
    .mockRejectedValueOnce(new Error('timeout'));
  await deliverQueued(prisma, send, NOON);
  await deliverQueued(prisma, send, NOON);
  expect(send).toHaveBeenCalledTimes(2);
  const errors = (await prisma.outboundMessage.findMany({ where: { gymId } })).map((m) => m.error);
  expect(errors.sort()).toEqual([
    'No clear answer from WhatsApp. It may have arrived.',
    'WhatsApp refused it (error 131026)',
  ]);
});

it('leaves messages for sending by hand alone until the owner opens them', async () => {
  await createAnnouncement(prisma, owner, news({ audience: 'FEE_DUE' }), true);
  await deliverQueued(prisma, send, NOON);
  expect(send).not.toHaveBeenCalled();
  const { id } = await prisma.outboundMessage.findFirstOrThrow({ where: { gymId } });
  await markOpened(prisma, { ...owner, gymId: 'seed-gym' }, id);
  expect(await statuses()).toEqual(['QUEUED']);
  await markOpened(prisma, owner, id);
  expect(await statuses()).toEqual(['SENT']);
});

it('creates each automatic fee reminder once, with the UPI ID and QR code', async () => {
  expect(await queueFeeReminders(prisma, gymId)).toBe(1);
  expect(await queueFeeReminders(prisma, gymId)).toBe(0);
  await deliverQueued(prisma, send, NOON);
  const [phone, message] = send.mock.calls[0]!;
  expect(phone).toBe('+917000088001');
  expect(message.params).toContain('gym@bank');
  expect(message.qr).toMatch(/^upi:\/\/pay\?pa=gym%40bank.*am=1500\.00/);
});

it('asks for a fee once a day, and drops waiting requests when it is paid', async () => {
  const ask = () => queueFeeRequest(prisma, owner, 'messages-member-asha');
  expect(await ask()).toBe(true);
  expect(await ask()).toBe(false);
  expect(await queueFeeRequest(prisma, owner, 'messages-member-ravi')).toBe(false); // not due
  await recordPayment(prisma, owner, 'messages-sub-asha', addDays(today, 3));
  expect(await statuses()).toEqual([]);
});
