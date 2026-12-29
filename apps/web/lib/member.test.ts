import { expect, it, vi } from 'vitest';

vi.mock('@fitcore/db', () => ({ getPrisma: vi.fn() }));
import { needsReview } from './member';

const today = '2026-12-29';
const adult = { dob: new Date('1996-04-12'), medicalFlags: [] as string[], healthScreenings: [] };
const screening = (needsDoctorClearance: boolean, clearedAt: Date | null) => [
  { needsDoctorClearance, clearedAt },
];

it('lets healthy adults straight through', () => {
  expect(needsReview(adult, today)).toBe(false);
  expect(needsReview({ ...adult, healthScreenings: screening(false, null) }, today)).toBe(false);
});
it('holds back flagged members and minors until staff clear them', () => {
  const flagged = { ...adult, medicalFlags: ['diabetes'] };
  const minor = { ...adult, dob: new Date('2010-06-05') };
  for (const m of [flagged, minor]) {
    expect(needsReview(m, today)).toBe(true);
    expect(needsReview({ ...m, healthScreenings: screening(true, null) }, today)).toBe(true);
    expect(needsReview({ ...m, healthScreenings: screening(true, new Date()) }, today)).toBe(false);
  }
});
