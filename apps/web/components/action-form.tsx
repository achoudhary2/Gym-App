'use client';

import { type ReactNode, startTransition, useActionState } from 'react';
import type { ActionResult } from '@/lib/guarded';
import { Button } from './ui/button';
import { FieldError } from './ui/field';
import { cn } from '@/lib/utils';

/** One-button form for a server action. What was typed stays in place when there is an error. */
export function ActionForm({
  action,
  fields = {},
  label,
  variant,
  confirm: question,
  className,
  children,
}: {
  action: (state: ActionResult, form: FormData) => Promise<ActionResult>;
  fields?: Record<string, string>;
  label: string;
  variant?: 'default' | 'outline';
  /** Asked before a change that cannot be undone. */
  confirm?: string;
  className?: string;
  children?: ReactNode;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form
      action={submit}
      onSubmit={(event) => {
        event.preventDefault();
        if (question && !window.confirm(question)) return;
        const form = new FormData(event.currentTarget);
        startTransition(() => submit(form));
      }}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <div className={cn('flex flex-wrap items-end gap-2', className)}>
        {children}
        <Button variant={variant} disabled={pending}>
          {label}
        </Button>
      </div>
      <FieldError>{state.error}</FieldError>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {!pending && state.done}
      </p>
    </form>
  );
}
