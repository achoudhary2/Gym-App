import { randomUUID } from 'node:crypto';
import { getPrisma } from '@fitcore/db';
import { canSendAutomatically, outgoingSchema, renderText, whatsAppLink } from '@fitcore/messaging';
import { buttonVariants } from '@/components/ui/button';
import { listMembers } from '@/lib/fees';
import { recipientsFor } from '@/lib/messages';
import { requirePageRole } from '@/lib/require-role';
import { Composer, OpenLink, RefreshWhileSending } from './composer';

export const metadata = { title: 'Announcements' };

const KIND = { NEWS: 'Gym news', OFFER: 'Offer' };
const AUDIENCE = { ALL: 'All members', FEE_DUE: 'Members with a fee due' };

export default async function AnnouncementsPage() {
  const user = await requirePageRole('OWNER');
  const prisma = getPrisma();
  const automatic = canSendAutomatically();
  const [{ gym, members }, past] = await Promise.all([
    listMembers(prisma, user),
    prisma.announcement.findMany({
      where: { gymId: user.gymId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        messages: {
          orderBy: { member: { user: { name: 'asc' } } },
          include: { member: { select: { user: { select: { name: true, phone: true } } } } },
        },
      },
    }),
  ]);
  const count = (kind: 'NEWS' | 'OFFER', audience: 'ALL' | 'FEE_DUE') => {
    const { ready, blocked } = recipientsFor(members, kind, audience);
    return {
      ready: ready.length,
      blocked: blocked.map((b) => ({ name: b.member.name, reason: b.reason })),
    };
  };
  const date = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: gym.timezone,
  });
  const sending = past.some((a) => a.messages.some((m) => m.status === 'QUEUED' && !m.sendByHand));

  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="display text-4xl sm:text-5xl">Announcements</h1>
      <p className="mt-2 max-w-2xl text-lg text-muted-foreground">
        {automatic
          ? 'Write once, and the app sends it to each member on WhatsApp.'
          : 'WhatsApp Business is not connected, so you send each message from your own WhatsApp with one tap.'}
      </p>
      <Composer
        key={past[0]?.id}
        id={randomUUID()}
        gymName={gym.name}
        automatic={automatic}
        counts={{
          NEWS: { ALL: count('NEWS', 'ALL'), FEE_DUE: count('NEWS', 'FEE_DUE') },
          OFFER: { ALL: count('OFFER', 'ALL'), FEE_DUE: count('OFFER', 'FEE_DUE') },
        }}
      />
      {sending && <RefreshWhileSending />}

      <h2 className="display mt-12 text-2xl">Sent before</h2>
      {past.length === 0 && (
        <p className="mt-3 text-muted-foreground">Your announcements will be listed here.</p>
      )}
      <ul className="mt-4 space-y-4">
        {past.map((a, index) => {
          const total = a.messages.length;
          const sent = a.messages.filter((m) => m.status !== 'QUEUED' && m.status !== 'FAILED');
          const failed = a.messages.filter((m) => m.status === 'FAILED').length;
          const byHand = a.messages.some((m) => m.sendByHand);
          return (
            <li key={a.id} className="rounded-xl border bg-card p-5">
              <p className="text-sm text-muted-foreground">
                {date.format(a.createdAt)} · {KIND[a.kind]} · {AUDIENCE[a.audience]}
              </p>
              <p className="mt-2 whitespace-pre-line">{a.message}</p>
              <p className="mt-3 font-semibold">
                {total === 0
                  ? 'No member could get this on WhatsApp'
                  : `${byHand ? 'Opened for' : 'Sent to'} ${sent.length} of ${total} members${failed ? `, ${failed} failed` : ''}`}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {total > 0 && (
                  <details open={byHand && index === 0} className="w-full">
                    <summary className="cursor-pointer font-medium text-primary">
                      Show members
                    </summary>
                    <ul className="mt-2 divide-y">
                      {a.messages.map((m) => {
                        const { name, phone } = m.member.user;
                        const outgoing = outgoingSchema.safeParse(m.payload);
                        return (
                          <li
                            key={m.id}
                            className="flex flex-wrap items-center justify-between gap-3 py-3"
                          >
                            <span>{name}</span>
                            {m.sendByHand && outgoing.success ? (
                              <OpenLink
                                id={m.id}
                                name={name}
                                opened={m.status !== 'QUEUED'}
                                href={whatsAppLink(phone, renderText(outgoing.data))}
                              />
                            ) : (
                              <span className="text-muted-foreground">
                                {m.status === 'FAILED'
                                  ? m.error
                                  : m.status === 'QUEUED'
                                    ? 'Waiting'
                                    : 'Sent'}
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                )}
                {a.kind === 'NEWS' && (
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${gym.name}:\n\n${a.message}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonVariants({ variant: 'outline' })}
                  >
                    Share to a WhatsApp group
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
