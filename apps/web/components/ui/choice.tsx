'use client';

import { useId } from 'react';
import { cn } from '@/lib/utils';
import { FieldError } from './field';

const tile =
  'flex min-h-11 cursor-pointer items-center rounded-md border bg-card px-4 py-2 has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring';

interface GroupProps<T extends string> {
  legend: string;
  hint?: string;
  options: readonly { value: T; label: string; detail?: string }[];
  error?: string;
}

function Group<T extends string>({
  legend,
  hint,
  options,
  error,
  type,
  isChecked,
  onPick,
}: GroupProps<T> & {
  type: 'radio' | 'checkbox';
  isChecked: (value: T) => boolean;
  onPick: (value: T) => void;
}) {
  const name = useId();
  const detailed = options.some((o) => o.detail);
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="font-medium">{legend}</legend>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      <div className={cn('mt-2 flex gap-2', detailed ? 'flex-col' : 'flex-wrap')}>
        {options.map(({ value, label, detail }) => (
          <label key={value} className={tile}>
            <input
              type={type}
              name={name}
              className="sr-only"
              checked={isChecked(value)}
              onChange={() => onPick(value)}
            />
            <span>
              {label}
              {detail && <span className="block text-sm opacity-80">{detail}</span>}
            </span>
          </label>
        ))}
      </div>
      <FieldError id={`${name}-error`}>{error}</FieldError>
    </fieldset>
  );
}

export function RadioGroup<T extends string>({
  value,
  onChange,
  ...props
}: GroupProps<T> & { value?: T; onChange: (value: T) => void }) {
  return <Group {...props} type="radio" isChecked={(v) => v === value} onPick={onChange} />;
}

export function CheckboxGroup<T extends string>({
  value,
  onChange,
  ...props
}: GroupProps<T> & { value: T[]; onChange: (value: T[]) => void }) {
  return (
    <Group
      {...props}
      type="checkbox"
      isChecked={(v) => value.includes(v)}
      onPick={(v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])}
    />
  );
}

export function Checkbox({
  label,
  checked,
  onChange,
  error,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
}) {
  const id = useId();
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3 py-1">
        <input
          type="checkbox"
          className="mt-0.5 size-5 shrink-0 accent-primary"
          checked={checked}
          aria-describedby={error ? id : undefined}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span>{label}</span>
      </label>
      <FieldError id={id}>{error}</FieldError>
    </div>
  );
}
