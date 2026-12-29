import { hasLiveAssistant } from '@fitcore/ai';
import { getPrisma } from '@fitcore/db';
import { redirect } from 'next/navigation';
import { allowAssistant } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { loadMember } from '@/lib/member';
import { requirePageRole } from '@/lib/require-role';
import { Chat } from './chat';

export const metadata = { title: 'Assistant · FitCore Gym' };

export default async function AssistantPage() {
  const user = await requirePageRole('MEMBER');
  const member = await loadMember(user.id);
  if (!member) redirect('/onboarding');
  const prisma = getPrisma();
  const consent = await prisma.consent.findFirst({
    where: { userId: user.id, type: 'AI_COACH' },
    orderBy: { createdAt: 'desc' },
  });

  if (!consent?.granted) {
    return (
      <main className="mx-auto max-w-xl px-5 py-10">
        <h1 className="display text-4xl">Ask the assistant</h1>
        <p className="mt-4 text-lg">
          Get quick answers about your workout, your meals, a dish or how to do an exercise.
        </p>
        <p className="mt-4">
          To answer, it sends your first name, goal, diet type, food allergies, daily plan and
          messages to an AI service. It never sends your phone number or health answers. You can
          turn it off in your profile at any time.
        </p>
        <form action={allowAssistant} className="mt-6">
          <Button size="lg">Turn on the assistant</Button>
        </form>
      </main>
    );
  }

  const messages = await prisma.chatMessage.findMany({
    where: { thread: { memberId: member.id, channel: 'APP' } },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: { id: true, role: true, content: true },
  });
  return (
    <Chat
      live={hasLiveAssistant()}
      initial={messages
        .reverse()
        .map((m) => ({ id: m.id, mine: m.role === 'USER', text: m.content }))}
    />
  );
}
