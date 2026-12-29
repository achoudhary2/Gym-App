import { type ChatTurn, safetyReply, streamReply, type Usage } from '@fitcore/ai';
import { getPrisma } from '@fitcore/db';
import { z } from 'zod';
import { coachContext } from '@/lib/coach-context';
import { loadMember } from '@/lib/member';
import { AccessError, requireRole } from '@/lib/require-role';

const bodySchema = z.object({ message: z.string().trim().min(1).max(1000) });
const HISTORY = 20;
const DAY_MS = 86_400_000;

const fail = (status: number, error: string) => Response.json({ error }, { status });
const text = (body: BodyInit) =>
  new Response(body, {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });

export async function POST(request: Request) {
  let user;
  try {
    user = await requireRole('MEMBER');
  } catch (error) {
    if (error instanceof AccessError) return fail(error.status, error.message);
    throw error;
  }
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return fail(400, 'Write a message of up to 1,000 characters.');
  const { message } = body.data;

  const prisma = getPrisma();
  const member = await loadMember(user.id);
  if (!member) return fail(409, 'Finish setting up your profile first.');
  const consent = await prisma.consent.findFirst({
    where: { userId: user.id, type: 'AI_COACH' },
    orderBy: { createdAt: 'desc' },
  });
  if (!consent?.granted) return fail(403, 'Turn on the assistant first.');

  const { gymId } = member;
  const thread = await prisma.chatThread.upsert({
    where: { memberId_channel: { memberId: member.id, channel: 'APP' } },
    update: {},
    create: { gymId, memberId: member.id, channel: 'APP' },
  });
  const save = (role: 'USER' | 'ASSISTANT', content: string, usage?: Usage) =>
    prisma.chatMessage.create({ data: { gymId, threadId: thread.id, role, content, ...usage } });

  // Safety replies come first: no daily limit and no AI call can get in their way.
  const urgent = safetyReply(message);
  if (urgent) {
    await save('USER', message);
    await save('ASSISTANT', urgent);
    return text(urgent);
  }

  const limit = Number(process.env.AI_DAILY_MSG_LIMIT) || 40;
  const used = await prisma.chatMessage.count({
    where: { threadId: thread.id, role: 'USER', createdAt: { gt: new Date(Date.now() - DAY_MS) } },
  });
  if (used >= limit)
    return fail(429, 'You have reached the daily message limit. Try again tomorrow.');

  const recent = await prisma.chatMessage.findMany({
    where: { threadId: thread.id },
    orderBy: { createdAt: 'desc' },
    take: HISTORY,
  });
  const turns: ChatTurn[] = recent
    .reverse()
    .map((m) => ({ role: m.role === 'USER' ? 'user' : 'assistant', content: m.content }));
  await save('USER', message);

  const abort = new AbortController();
  let usage: Usage | undefined;
  const reply = streamReply({
    context: await coachContext(member, message),
    turns: [...turns, { role: 'user', content: message }],
    signal: abort.signal,
    onUsage: (u) => (usage = u),
  });
  // Wait for the first words, so a failed call can still be answered with an error status.
  let first;
  try {
    first = await reply.next();
  } catch (error) {
    console.error('[assistant] call failed:', error instanceof Error ? error.message : error);
    return fail(502, 'The assistant is not available right now. Try again in a minute.');
  }

  const encoder = new TextEncoder();
  let answer = '';
  return text(
    new ReadableStream({
      async start(controller) {
        try {
          for (let part = first; !part.done; part = await reply.next()) {
            answer += part.value;
            controller.enqueue(encoder.encode(part.value));
          }
          await save('ASSISTANT', answer, usage);
          controller.close();
        } catch (error) {
          if (!abort.signal.aborted) {
            console.error(
              '[assistant] reply cut off:',
              error instanceof Error ? error.message : error,
            );
            controller.error(error);
          }
        }
      },
      cancel: () => abort.abort(),
    }),
  );
}
