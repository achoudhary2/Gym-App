'use client';

import type { OnboardingStep } from '@fitcore/shared';
import { useState, useTransition } from 'react';
import { updateSection } from '@/app/actions';
import { type Answers, StepFields, stepErrors, STEPS, toInput } from '@/components/profile-fields';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';

type Summary = Record<OnboardingStep, [label: string, value: string][]>;

export function ProfileSections({ answers, summary }: { answers: Answers; summary: Summary }) {
  const [editing, setEditing] = useState<OnboardingStep | null>(null);
  const [saved, setSaved] = useState<OnboardingStep | null>(null);
  return (
    <div className="mt-8 divide-y rounded-xl border bg-card">
      {STEPS.map(({ key, title }) => (
        <section key={key} aria-label={title} className="p-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold">{title}</h2>
            {editing !== key && (
              <Button
                variant="outline"
                aria-label={`Edit ${title.toLowerCase()}`}
                onClick={() => {
                  setSaved(null);
                  setEditing(key);
                }}
              >
                Edit
              </Button>
            )}
          </div>
          {editing === key ? (
            <Editor
              step={key}
              start={answers}
              onClose={(didSave) => {
                setEditing(null);
                setSaved(didSave ? key : null);
              }}
            />
          ) : (
            <>
              <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-3">
                {summary[key].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="first-letter:uppercase">{value}</dd>
                  </div>
                ))}
              </dl>
              <p role="status" className="text-sm font-medium text-primary">
                {saved === key && <span className="mt-3 block">Changes saved</span>}
              </p>
            </>
          )}
        </section>
      ))}
    </div>
  );
}

function Editor({
  step,
  start,
  onClose,
}: {
  step: OnboardingStep;
  start: Answers;
  onClose: (saved: boolean) => void;
}) {
  const [answers, setAnswers] = useState(start);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState('');
  const [saving, startSaving] = useTransition();

  function save() {
    const found = stepErrors(step, answers);
    setErrors(found);
    setFailure('');
    if (Object.keys(found).length > 0) return;
    startSaving(async () => {
      const result = await updateSection(step, toInput(answers)[step]);
      if (result.error) setFailure(result.error);
      else onClose(true);
    });
  }

  return (
    <form
      noValidate
      className="mt-6 flex flex-col gap-7"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <StepFields
        step={step}
        answers={answers}
        errors={errors}
        onChange={(change) => setAnswers((current) => ({ ...current, ...change }))}
      />
      <FieldError>{failure}</FieldError>
      <div className="flex gap-3">
        <Button size="lg" disabled={saving}>
          {saving ? 'Saving' : 'Save changes'}
        </Button>
        <Button
          type="button"
          size="lg"
          variant="outline"
          disabled={saving}
          onClick={() => onClose(false)}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
