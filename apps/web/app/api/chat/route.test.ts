import { beforeEach, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  requireRole: vi.fn(),
  loadMember: vi.fn(),
  streamReply: vi.fn(),
  consent: vi.fn(),
  count: vi.fn(),
  create: vi.fn(),
}));
vi.mock('@fitcore/ai', async (original) => ({
  ...(await original<typeof import('@fitcore/ai')>()),
  streamReply: m.streamReply,
}));
vi.mock('@fitcore/db', () => ({
  getPrisma: () => ({
    consent: { findFirst: m.consent },
    chatThread: { upsert: async () => ({ id: 't' }) },
    chatMessage: { create: m.create, count: m.count, findMany: async () => [] },
  }),
}));
vi.mock('@/lib/member', () => ({ loadMember: m.loadMember }));
vi.mock('@/lib/coach-context', () => ({ coachContext: async () => ({}) }));
vi.mock('@/lib/require-role', () => ({
  requireRole: m.requireRole,
  AccessError: class extends Error {
    constructor(readonly status: number) {
      super('no');
    }
  },
}));

import { AccessError } from '@/lib/require-role';
import { POST } from './route';

const post = (message: unknown) =>
  POST(new Request('http://x/api/chat', { method: 'POST', body: JSON.stringify({ message }) }));

beforeEach(() => {
  vi.resetAllMocks();
  m.requireRole.mockResolvedValue({ id: 'u' });
  m.loadMember.mockResolvedValue({ id: 'm', gymId: 'g' });
  m.consent.mockResolvedValue({ granted: true });
  m.count.mockResolvedValue(0);
  m.streamReply.mockImplementation(async function* () {
    yield 'Eat ';
    yield 'dal';
  });
});

it('needs a signed-in member, a message and consent', async () => {
  m.requireRole.mockRejectedValueOnce(new AccessError(401));
  expect((await post('hi')).status).toBe(401);
  expect((await post('  ')).status).toBe(400);
  expect((await post('x'.repeat(1001))).status).toBe(400);
  m.consent.mockResolvedValueOnce({ granted: false });
  expect((await post('hi')).status).toBe(403);
  expect(m.streamReply).not.toHaveBeenCalled();
});

it('streams and saves the reply', async () => {
  expect(await (await post('hi')).text()).toBe('Eat dal');
  expect(m.create.mock.calls.map((c) => c[0].data.content)).toEqual(['hi', 'Eat dal']);
});

it('answers emergencies without the AI, even over the limit', async () => {
  m.count.mockResolvedValue(999);
  expect(await (await post('I have chest pain')).text()).toContain('112');
  expect(m.streamReply).not.toHaveBeenCalled();
  expect((await post('hi')).status).toBe(429);
});

it('reports a failed AI call', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  m.streamReply.mockImplementation(async function* () {
    await Promise.reject(new Error('down'));
    yield '';
  });
  expect((await post('hi')).status).toBe(502);
});
