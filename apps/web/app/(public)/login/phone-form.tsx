'use client';

import { useActionState, useState } from 'react';
import { checkCode, type FormState, sendCode } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';

export function PhoneForm() {
  const [phone, setPhone] = useState('');
  const [sent, send, sending] = useActionState<FormState, FormData>(sendCode, {});
  const [changing, setChanging] = useState(false);

  if (sent.phone && !changing) {
    return (
      <CodeForm
        phone={sent.phone}
        devCode={sent.devCode}
        onChangeNumber={() => setChanging(true)}
      />
    );
  }
  return (
    <form
      action={(form) => {
        setChanging(false);
        send(form);
      }}
      className="flex flex-col gap-6"
    >
      <div>
        <h1 className="display text-4xl">Sign in or join</h1>
        <p className="mt-2 text-muted-foreground">
          We&apos;ll send a 6-digit code to your phone. New members start here too.
        </p>
      </div>
      <Field
        id="phone"
        label="Mobile number"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        error={sent.error}
        required
      />
      <Button size="lg" disabled={sending}>
        {sending ? 'Sending code' : 'Send code'}
      </Button>
    </form>
  );
}

function CodeForm({
  phone,
  devCode,
  onChangeNumber,
}: {
  phone: string;
  devCode?: string;
  onChangeNumber: () => void;
}) {
  const [state, check, checking] = useActionState<FormState, FormData>(checkCode, {});
  return (
    <form action={check} className="flex flex-col gap-6">
      <div>
        <h1 className="display text-4xl">Enter your code</h1>
        <p className="mt-2 text-muted-foreground">
          {devCode ? 'For' : 'Sent to'} {phone}. It works for 5 minutes.
        </p>
      </div>
      {devCode && (
        <p className="rounded-md bg-plate-yellow px-4 py-3 text-ink">
          Test mode, nothing was sent. Your code is{' '}
          <strong className="text-lg tabular-nums">{devCode}</strong>
        </p>
      )}
      <input type="hidden" name="phone" value={phone} />
      <Field
        id="code"
        label="6-digit code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        title="6 digits"
        error={state.error}
        autoFocus
        required
      />
      <Button size="lg" disabled={checking}>
        {checking ? 'Checking code' : 'Continue'}
      </Button>
      <Button type="button" variant="outline" onClick={onChangeNumber}>
        Change number or resend
      </Button>
    </form>
  );
}
