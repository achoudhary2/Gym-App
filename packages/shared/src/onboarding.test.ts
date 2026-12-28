import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ageOn, isMinor, onboardingSchema, onboardingSteps, parqFlags } from './onboarding';

beforeEach(() => void vi.useFakeTimers({ now: new Date('2026-12-28T06:00:00Z') }));
afterEach(() => void vi.useRealTimers());

const adult = { name: 'Asha', dob: '1996-04-12', sex: 'FEMALE', guardianConsent: false } as const;
const messages = (r: { error?: { issues: { path: PropertyKey[] }[] } }) =>
  r.error?.issues.map((i) => i.path.join('.')) ?? [];

describe('age', () => {
  it('changes on the birthday, not before', () => {
    expect(ageOn('2008-12-29', '2026-12-28')).toBe(17);
    expect(ageOn('2008-12-28', '2026-12-28')).toBe(18);
    expect(isMinor('2008-12-29')).toBe(true);
    expect(isMinor('2008-12-28')).toBe(false);
  });
});

describe('basics', () => {
  it('needs no guardian for adults', () => {
    expect(onboardingSteps.basics.safeParse(adult).success).toBe(true);
  });
  it('needs a full guardian record for minors', () => {
    const minor = { ...adult, dob: '2010-06-05' };
    expect(messages(onboardingSteps.basics.safeParse(minor))).toEqual([
      'guardianName',
      'guardianPhone',
      'guardianConsent',
    ]);
    const guardian = { guardianName: 'Ravi', guardianPhone: '9876543210', guardianConsent: true };
    expect(onboardingSteps.basics.safeParse({ ...minor, ...guardian }).success).toBe(true);
  });
  it('rejects children, impossible dates and future dates', () => {
    for (const dob of ['2015-01-01', '2026-02-30', '2030-01-01']) {
      expect(messages(onboardingSteps.basics.safeParse({ ...adult, dob }))).toEqual(['dob']);
    }
  });
});

describe('medical', () => {
  const none = {
    heart_condition: false,
    chest_pain: false,
    dizziness: false,
    pregnancy: false,
    recent_surgery: false,
    diabetes: false,
    high_bp: false,
  };
  it('requires every PAR-Q answer', () => {
    const missing = { ...none, diabetes: undefined };
    expect(messages(onboardingSteps.medical.safeParse({ parq: missing, injuries: [] }))).toEqual([
      'parq.diabetes',
    ]);
  });
  it('flags each yes', () => {
    expect(parqFlags(none)).toEqual([]);
    expect(parqFlags({ ...none, high_bp: true, diabetes: true })).toEqual(['diabetes', 'high_bp']);
  });
});

describe('schedule', () => {
  const consents = {
    HEALTH_DATA: true,
    AI_COACH: false,
    WHATSAPP_UTILITY: false,
    WHATSAPP_MARKETING: false,
  } as const;
  it('allows 2 to 6 distinct days', () => {
    const parse = (trainingDays: string[]) =>
      onboardingSteps.schedule.safeParse({ trainingDays, preferredTime: '07:00', consents })
        .success;
    expect(parse(['MON', 'WED'])).toBe(true);
    expect(parse(['MON', 'MON'])).toBe(false);
    expect(parse(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'])).toBe(false);
  });
  it('needs health-data consent but leaves the others optional', () => {
    const r = onboardingSteps.schedule.safeParse({
      trainingDays: ['MON', 'WED'],
      preferredTime: '07:00',
      consents: { ...consents, HEALTH_DATA: false },
    });
    expect(messages(r)).toEqual(['consents.HEALTH_DATA']);
  });
});

it('rejects an empty submission', () => {
  expect(onboardingSchema.safeParse({}).success).toBe(false);
});
