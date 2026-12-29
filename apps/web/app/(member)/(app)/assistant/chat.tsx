'use client';

import { SendHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';

interface Message {
  id: string;
  mine: boolean;
  text: string;
}
const SUGGESTIONS = [
  'What is my workout today?',
  'How many calories in poha?',
  'How do I do a goblet squat?',
  'How much protein do I need?',
];

export function Chat({ live, initial }: { live: boolean; initial: Message[] }) {
  const [messages, setMessages] = useState(initial);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const end = useRef<HTMLDivElement>(null);

  // The braces matter: newer browsers return a promise here, and React would call it as a cleanup.
  useEffect(() => {
    void end.current?.scrollIntoView({ block: 'end' });
  }, [messages, error]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    const id = String(Date.now());
    const mine = { id: `${id}-q`, mine: true, text: message };
    setMessages((list) => [...list, mine]);
    setDraft('');
    setError('');
    setBusy(true);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message }),
      });
      if (!response.ok || !response.body) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error);
      }
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let answer = '';
      for (let part = await reader.read(); !part.done; part = await reader.read()) {
        answer += part.value;
        const reply = { id, mine: false, text: answer };
        setMessages((list) => [...list.filter((m) => m.id !== id), reply]);
      }
    } catch (cause) {
      const known = cause instanceof Error && cause.name === 'Error' ? cause.message : '';
      setError(known || 'The message did not go through. Check your connection and try again.');
      setDraft(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-10.5rem)] max-w-2xl flex-col px-5 pt-8 sm:min-h-[calc(100dvh-4.1rem)]">
      <h1 className="display text-4xl">Ask the assistant</h1>
      {!live && (
        <p className="mt-4 rounded-md bg-plate-yellow px-4 py-3 text-ink">
          Sample mode: replies come from the gym&apos;s own dish and exercise lists, not from AI
          yet.
        </p>
      )}
      <div role="log" aria-label="Conversation" className="flex flex-1 flex-col gap-3 py-6">
        {messages.length === 0 && (
          <p className="text-muted-foreground">
            Ask about your workout, your meals, a dish or how to do an exercise.
          </p>
        )}
        {messages.map((m) => (
          <p
            key={m.id}
            className={
              m.mine
                ? 'max-w-[85%] self-end rounded-xl rounded-br-sm bg-primary px-4 py-2.5 whitespace-pre-wrap text-primary-foreground'
                : 'max-w-[85%] self-start rounded-xl rounded-bl-sm border bg-card px-4 py-2.5 whitespace-pre-wrap'
            }
          >
            <span className="sr-only">{m.mine ? 'You: ' : 'Assistant: '}</span>
            {m.text}
          </p>
        ))}
        {busy && messages.at(-1)?.mine && (
          <p className="self-start text-muted-foreground">Writing a reply</p>
        )}
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        <div ref={end} className="scroll-mb-40" />
      </div>
      <div className="sticky bottom-16 -mx-5 border-t bg-background px-5 py-3 sm:bottom-0">
        {messages.length < 6 && (
          <ul className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {SUGGESTIONS.map((s) => (
              <li key={s} className="shrink-0">
                <Button variant="outline" disabled={busy} onClick={() => send(s)}>
                  {s}
                </Button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void send(draft);
          }}
        >
          <Input
            aria-label="Your message"
            placeholder="Ask about food or training"
            maxLength={1000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <Button size="lg" disabled={busy || !draft.trim()}>
            <SendHorizontal aria-hidden className="size-5" />
            Send
          </Button>
        </form>
        <p className="mt-2 text-sm text-muted-foreground">
          General fitness guidance, not medical advice.
        </p>
      </div>
    </main>
  );
}
