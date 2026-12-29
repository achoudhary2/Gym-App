'use client';

import { type ReactNode, useActionState } from 'react';
import { Button } from './ui/button';
import { FieldError } from './ui/field';

type Result = { error?: string };

/** One-button form for a server action, with its error shown next to the button. */
export function ActionForm({
  action,
  fields = {},
  label,
  variant,
  children,
}: {
  action: (state: Result, form: FormData) => Promise<Result>;
  fields?: Record<string, string>;
  label: string;
  variant?: 'default' | 'outline';
  children?: ReactNode;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form action={submit}>
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <div className="flex flex-wrap items-end gap-2">
        {children}
        <Button variant={variant} disabled={pending}>
          {label}
        </Button>
      </div>
      <FieldError>{state.error}</FieldError>
    </form>
  );
}
