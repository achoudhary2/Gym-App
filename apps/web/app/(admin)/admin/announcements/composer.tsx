'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { announce, opened } from '@/app/owner-actions';
import { ActionForm } from '@/components/action-form';
import { buttonVariants } from '@/components/ui/button';

type Kind = 'NEWS' | 'OFFER';
type Audience = 'ALL' | 'FEE_DUE';
interface Count {
  ready: number;
  blocked: { name: string; reason: string }[];
}
const MAX = 600;
const members = (n: number) => `${n} ${n === 1 ? 'member' : 'members'}`;

export function Composer({
  id,
  gymName,
  automatic,
  counts,
}: {
  id: string;
  gymName: string;
  automatic: boolean;
  counts: Record<Kind, Record<Audience, Count>>;
}) {
  const [draftId] = useState(id); // stays the same if the page refreshes, so a retry counts once
  const [kind, setKind] = useState<Kind>('NEWS');
  const [audience, setAudience] = useState<Audience>('ALL');
  const [message, setMessage] = useState('');
  const { ready, blocked } = counts[kind][audience];
  const select = 'h-12 w-full rounded-md border bg-card px-3 text-base';

  return (
    <section aria-label="New announcement" className="mt-8 rounded-xl border bg-card p-5">
      <ActionForm
        action={announce}
        fields={{ id: draftId }}
        label={automatic ? `Send to ${members(ready)}` : `Prepare for ${members(ready)}`}
        confirm={automatic ? `Send this WhatsApp message to ${members(ready)} now?` : undefined}
        className="flex-col items-stretch gap-4 sm:items-start"
      >
        <div className="grid w-full gap-4 sm:grid-cols-2">
          <label className="font-medium">
            Type
            <select
              name="kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as Kind)}
              className={`mt-1.5 ${select}`}
            >
              <option value="NEWS">Gym news, such as timings or holidays</option>
              <option value="OFFER">Offer or promotion</option>
            </select>
          </label>
          <label className="font-medium">
            Send to
            <select
              name="audience"
              value={audience}
              onChange={(e) => setAudience(e.target.value as Audience)}
              className={`mt-1.5 ${select}`}
            >
              <option value="ALL">All members</option>
              <option value="FEE_DUE">Members with a fee due</option>
            </select>
          </label>
        </div>
        <label className="w-full font-medium">
          Message
          <textarea
            name="message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            maxLength={MAX}
            required
            placeholder="The gym is closed tomorrow. We open again the day after at 6 am."
            className="mt-1.5 w-full rounded-md border bg-card p-3 text-base font-normal focus-visible:outline-2 focus-visible:outline-ring"
          />
          <span className="text-sm font-normal text-muted-foreground tabular-nums">
            {message.length} of {MAX} characters
          </span>
        </label>
        {message.trim() && (
          <div className="w-full max-w-md rounded-xl rounded-tl-sm bg-muted p-4">
            <p className="mb-2 text-sm text-muted-foreground">The member sees</p>
            <p className="whitespace-pre-line">
              {`Hi Asha, ${kind === 'OFFER' ? 'an offer' : 'a message'} from ${gymName}:\n\n${message.replace(/\s+/g, ' ').trim()}\n\n${
                kind === 'OFFER'
                  ? 'You can turn offers off in your profile.'
                  : 'You can turn these messages off in your profile.'
              }`}
            </p>
          </div>
        )}
        {blocked.length > 0 && (
          <details className="w-full">
            <summary className="cursor-pointer">
              {members(blocked.length)} will not get it on WhatsApp
            </summary>
            <ul className="mt-2 text-muted-foreground">
              {blocked.map((b, i) => (
                <li key={i}>
                  {b.name}: {b.reason}
                </li>
              ))}
            </ul>
          </details>
        )}
        {kind === 'NEWS' && audience === 'ALL' && (
          <p className="text-muted-foreground">
            Every member also sees it on their Today page for a week.
          </p>
        )}
      </ActionForm>
    </section>
  );
}

export function OpenLink({
  id,
  name,
  href,
  opened: done,
}: {
  id: string;
  name: string;
  href: string;
  opened: boolean;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={`${done ? 'Open again' : 'Open WhatsApp'} for ${name}`}
      onClick={() => void opened(id)}
      className={buttonVariants({ variant: done ? 'outline' : 'default' })}
    >
      {done ? 'Open again' : 'Open WhatsApp'}
    </a>
  );
}

export function RefreshWhileSending() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 5_000);
    return () => clearInterval(timer);
  }, [router]);
  return (
    <p role="status" className="mt-4 text-muted-foreground">
      Some messages are waiting. They go out between 6:00 and 21:30, at most 3 a day per member.
    </p>
  );
}
