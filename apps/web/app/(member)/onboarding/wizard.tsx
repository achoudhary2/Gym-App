'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { completeOnboarding } from '@/app/actions';
import { emptyAnswers, StepFields, stepErrors, STEPS, toInput } from '@/components/profile-fields';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';

export function Wizard() {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState(emptyAnswers);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState('');
  const [saving, startSaving] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const step = STEPS[index] ?? STEPS[0]!;

  // Move focus to each new step's title, so keyboard and screen-reader users start at the top.
  const shown = useRef(0);
  useEffect(() => {
    if (shown.current !== index) heading.current?.focus();
    shown.current = index;
  }, [index]);
  useEffect(() => {
    if (Object.keys(errors).length === 0) return;
    const alert = form.current?.querySelector('[role=alert]');
    const box = alert?.closest('fieldset, div');
    box?.querySelector<HTMLElement>('input')?.focus();
  }, [errors]);

  function next() {
    const found = stepErrors(step.key, answers);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    setErrors({});
    setSaveError('');
    if (index < STEPS.length - 1) {
      setIndex(index + 1);
      window.scrollTo(0, 0);
      return;
    }
    startSaving(async () => {
      const failed = await completeOnboarding(toInput(answers));
      if (failed?.error) setSaveError(failed.error);
    });
  }

  return (
    <main className="mx-auto max-w-lg px-6 py-10">
      <p className="text-sm text-muted-foreground">
        Step {index + 1} of {STEPS.length}
      </p>
      <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none"
          style={{ width: `${((index + 1) / STEPS.length) * 100}%` }}
        />
      </div>
      <h1 ref={heading} tabIndex={-1} className="mt-6 display text-4xl outline-none">
        {step.title}
      </h1>
      <form
        ref={form}
        noValidate
        className="mt-8 flex flex-col gap-8"
        onSubmit={(e) => {
          e.preventDefault();
          next();
        }}
      >
        <StepFields
          step={step.key}
          answers={answers}
          errors={errors}
          onChange={(change) => setAnswers((current) => ({ ...current, ...change }))}
        />
        <FieldError>{saveError}</FieldError>
        <div className="flex gap-3">
          {index > 0 && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={saving}
              onClick={() => {
                setErrors({});
                setIndex(index - 1);
              }}
            >
              Back
            </Button>
          )}
          <Button size="lg" className="flex-1" disabled={saving}>
            {index < STEPS.length - 1 ? 'Next' : saving ? 'Saving profile' : 'Finish'}
          </Button>
        </div>
      </form>
    </main>
  );
}
