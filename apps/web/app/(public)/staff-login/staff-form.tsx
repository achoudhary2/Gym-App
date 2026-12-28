'use client';

import { useActionState, useState } from 'react';
import { type FormState, staffSignIn } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Field, FieldError } from '@/components/ui/field';

export function StaffForm() {
  const [email, setEmail] = useState('');
  const [state, submit, pending] = useActionState<FormState, FormData>(staffSignIn, {});
  return (
    <form action={submit} className="mt-6 flex flex-col gap-6">
      <Field
        id="email"
        label="Email"
        type="email"
        autoComplete="username"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <Field
        id="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        required
      />
      <FieldError>{state.error}</FieldError>
      <Button size="lg" disabled={pending}>
        {pending ? 'Signing in' : 'Sign in'}
      </Button>
    </form>
  );
}
