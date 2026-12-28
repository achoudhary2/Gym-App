import { createPrisma, hashPassword } from '@fitcore/db';
import type { OnboardingData } from '@fitcore/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { OTP_MAX_ATTEMPTS, OTP_MAX_PER_HOUR, OTP_TTL_MS, requestOtp, verifyOtp } from './otp';
import { saveOnboarding } from './save-onboarding';
import { MAX_FAILED_LOGINS, verifyStaffLogin } from './staff-login';

const prisma = createPrisma();
const gymId = 'seed-gym';
let n = 0;
let phone = '';
const send = vi.fn<(phone: string, code: string) => Promise<void>>();
const sender = { send };
const sentCode = () => send.mock.lastCall?.[1] ?? '';
const wrong = (code: string) => (code === '000000' ? '111111' : '000000');

beforeAll(async () => {
  const [row] = await prisma.$queryRaw<{ db: string }[]>`SELECT current_database() AS db`;
  if (row?.db !== 'fitcore_e2e') throw new Error('These tests only run on fitcore_e2e');
});
beforeEach(() => {
  send.mockReset().mockResolvedValue(undefined);
  phone = `+9170000${String(++n).padStart(5, '0')}`;
});
afterAll(() => prisma.$disconnect());

describe('one-time codes', () => {
  it('creates a member on first sign-in and accepts a code once', async () => {
    expect(await requestOtp(prisma, sender, phone)).toBe('sent');
    const results = await Promise.all([1, 2, 3].map(() => verifyOtp(prisma, phone, sentCode())));
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(results.find(Boolean)).toMatchObject({ role: 'MEMBER', phone });
  });

  it('never stores the code itself', async () => {
    await requestOtp(prisma, sender, phone);
    const row = await prisma.otpChallenge.findFirstOrThrow({ where: { phone } });
    expect(JSON.stringify(row.codeHash)).not.toContain(sentCode());
  });

  it('locks a code after too many wrong guesses, even in parallel', async () => {
    await requestOtp(prisma, sender, phone);
    await Promise.all(
      Array.from({ length: OTP_MAX_ATTEMPTS + 3 }, () =>
        verifyOtp(prisma, phone, wrong(sentCode())),
      ),
    );
    expect(await verifyOtp(prisma, phone, sentCode())).toBeNull();
  });

  it('rejects expired and replaced codes', async () => {
    await requestOtp(prisma, sender, phone);
    const first = sentCode();
    await requestOtp(prisma, sender, phone);
    if (first !== sentCode()) expect(await verifyOtp(prisma, phone, first)).toBeNull();
    await prisma.otpChallenge.updateMany({
      where: { phone },
      data: { expiresAt: new Date(Date.now() - OTP_TTL_MS) },
    });
    expect(await verifyOtp(prisma, phone, sentCode())).toBeNull();
  });

  it('allows 5 codes an hour per number, even in parallel', async () => {
    const results = await Promise.all(
      Array.from({ length: OTP_MAX_PER_HOUR + 3 }, () => requestOtp(prisma, sender, phone)),
    );
    expect(results.filter((r) => r === 'sent')).toHaveLength(OTP_MAX_PER_HOUR);
    expect(send).toHaveBeenCalledTimes(OTP_MAX_PER_HOUR);
  });

  it('sends no code to staff or disabled members, without saying so', async () => {
    await prisma.user.create({ data: { gymId, phone, name: 'T', role: 'TRAINER' } });
    expect(await requestOtp(prisma, sender, phone)).toBe('sent');
    await prisma.user.update({ where: { phone }, data: { role: 'MEMBER', status: 'DISABLED' } });
    expect(await requestOtp(prisma, sender, phone)).toBe('sent');
    expect(send).not.toHaveBeenCalled();
  });

  it('reports a delivery failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    send.mockRejectedValue(new Error('down'));
    expect(await requestOtp(prisma, sender, phone)).toBe('failed');
  });
});

describe('staff sign-in', () => {
  const create = async (role: 'TRAINER' | 'MEMBER') =>
    prisma.user.create({
      data: {
        gymId,
        phone,
        email: `t${n}@example.com`,
        name: 'T',
        role,
        passwordHash: await hashPassword('right-password'),
      },
    });

  it('accepts staff, ignoring email case, but never members', async () => {
    const user = await create('TRAINER');
    expect(await verifyStaffLogin(prisma, ` T${n}@Example.com `, 'right-password')).toBeTruthy();
    await prisma.user.update({ where: { id: user.id }, data: { role: 'MEMBER' } });
    expect(await verifyStaffLogin(prisma, `t${n}@example.com`, 'right-password')).toBeNull();
  });

  it('locks after repeated failures', async () => {
    await create('TRAINER');
    const email = `t${n}@example.com`;
    for (let i = 0; i < MAX_FAILED_LOGINS; i++) await verifyStaffLogin(prisma, email, 'nope');
    expect(await verifyStaffLogin(prisma, email, 'right-password')).toBeNull();
  });
});

describe('onboarding', () => {
  const data: OnboardingData = {
    basics: {
      name: 'Asha',
      dob: '1996-04-12',
      sex: 'FEMALE',
      guardianName: 'Not needed',
      guardianConsent: true,
    },
    body: { heightCm: 162, weightKg: 61 },
    goal: { goal: 'FAT_LOSS', activityLevel: 'LIGHT', experience: 'BEGINNER' },
    diet: { dietType: 'VEG', allergies: ['peanut'], cuisinePrefs: [], foodBudget: 250 },
    medical: {
      parq: {
        heart_condition: false,
        chest_pain: false,
        dizziness: false,
        pregnancy: false,
        recent_surgery: false,
        diabetes: true,
        high_bp: false,
      },
      injuries: ['knee'],
    },
    schedule: {
      trainingDays: ['MON', 'THU'],
      preferredTime: '07:00',
      consents: {
        HEALTH_DATA: true,
        AI_COACH: true,
        WHATSAPP_UTILITY: false,
        WHATSAPP_MARKETING: false,
      },
    },
  };
  const newUser = () => prisma.user.create({ data: { gymId, phone, name: '', role: 'MEMBER' } });
  const load = (id: string) =>
    prisma.user.findUniqueOrThrow({
      where: { id },
      include: { consents: true, profile: { include: { healthScreenings: true } } },
    });

  it('saves once on a double tap, with clearance flag and refused consents', async () => {
    const user = await newUser();
    const saved = await Promise.all([1, 2].map(() => saveOnboarding(prisma, user, data)));
    expect(saved.sort()).toEqual([false, true]);
    const row = await load(user.id);
    expect(row.name).toBe('Asha');
    expect(row.profile).toMatchObject({ medicalFlags: ['diabetes'], guardianName: null });
    expect(row.profile?.healthScreenings).toMatchObject([{ needsDoctorClearance: true }]);
    expect(Object.fromEntries(row.consents.map((c) => [c.type, c.granted]))).toEqual(
      data.schedule.consents,
    );
  });

  it('records the guardian for a minor', async () => {
    const user = await newUser();
    const basics = {
      ...data.basics,
      dob: `${new Date().getFullYear() - 15}-01-01`,
      guardianName: 'Ravi',
      guardianPhone: '98765 43210',
    };
    await saveOnboarding(prisma, user, { ...data, basics });
    const row = await load(user.id);
    expect(row.profile).toMatchObject({ guardianName: 'Ravi', guardianPhone: '+919876543210' });
    expect(row.consents.find((c) => c.type === 'GUARDIAN')?.granted).toBe(true);
  });
});
