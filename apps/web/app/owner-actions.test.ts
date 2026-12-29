import { beforeEach, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  requireRole: vi.fn(),
  createAnnouncement: vi.fn(),
  savePlan: vi.fn(),
  removeDemoPeople: vi.fn(),
  automatic: vi.fn(),
  after: vi.fn(),
}));
vi.mock('@fitcore/db', () => ({ getPrisma: () => ({}) }));
vi.mock('@fitcore/messaging', () => ({
  canSendAutomatically: m.automatic,
  MAX_ANNOUNCEMENT: 600,
}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/server', () => ({ after: m.after }));
vi.mock('@/lib/messages', () => ({ createAnnouncement: m.createAnnouncement }));
vi.mock('@/lib/gym-settings', async () => {
  const { z } = await import('zod');
  return {
    savePlan: m.savePlan,
    removeDemoPeople: m.removeDemoPeople,
    planSchema: z.object({ name: z.string().min(2, 'Enter a name'), isActive: z.boolean() }),
  };
});
vi.mock('@/lib/require-role', () => ({
  requireRole: m.requireRole,
  AccessError: class extends Error {},
}));

import { AccessError } from '@/lib/require-role';
import { announce, removeDemoAction, savePlanAction, sendFeeRequest } from './owner-actions';

const form = (values: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) f.set(k, v);
  return f;
};
const news = {
  id: '0b0e7f0e-6a51-4c1e-9d0c-2f1f5a3c9b11',
  kind: 'NEWS',
  audience: 'ALL',
  message: 'Closed tomorrow',
};
beforeEach(() => {
  vi.resetAllMocks();
  m.requireRole.mockResolvedValue({ id: 'o', gymId: 'g', role: 'OWNER' });
});

it('lets only the owner in', async () => {
  m.requireRole.mockRejectedValue(new AccessError(403));
  for (const action of [announce, removeDemoAction, savePlanAction, sendFeeRequest]) {
    expect(await action({}, form(news))).toHaveProperty('error');
  }
  expect(m.requireRole).toHaveBeenCalledWith('OWNER');
  expect(m.createAnnouncement).not.toHaveBeenCalled();
  expect(m.removeDemoPeople).not.toHaveBeenCalled();
});

it('checks an announcement before saving it', async () => {
  for (const bad of [
    { message: ' ' },
    { message: 'x'.repeat(601) },
    { kind: 'SPAM' },
    { id: '1' },
  ]) {
    expect(await announce({}, form({ ...news, ...bad }))).toHaveProperty('error');
  }
  expect(m.createAnnouncement).not.toHaveBeenCalled();
});

it('sends by itself only when WhatsApp is connected', async () => {
  m.automatic.mockReturnValueOnce(false).mockReturnValueOnce(true);
  await announce({}, form(news));
  expect(m.createAnnouncement.mock.calls[0]?.[3]).toBe(true);
  expect(m.after).not.toHaveBeenCalled();
  await announce({}, form(news));
  expect(m.createAnnouncement.mock.calls[1]?.[3]).toBe(false);
  expect(m.after).toHaveBeenCalledOnce();
});

it('reads an unticked box as off', async () => {
  await savePlanAction({}, form({ name: 'Monthly' }));
  expect(m.savePlan.mock.calls[0]?.[2]).toMatchObject({ isActive: false });
});
