import { getPrisma } from '@fitcore/db';
import type { ReactNode } from 'react';
import {
  addTrainerAction,
  removeDemoAction,
  removeTrainerAction,
  saveGymAction,
  saveOwnLoginAction,
  savePlanAction,
} from '@/app/owner-actions';
import { ActionForm } from '@/components/action-form';
import { Field } from '@/components/ui/field';
import { currentGym } from '@/lib/gym';
import { countDemoPeople } from '@/lib/gym-settings';
import { requirePageRole } from '@/lib/require-role';

export const metadata = { title: 'Settings' };

function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="mt-8 rounded-xl border bg-card p-5">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-1 mb-5 max-w-2xl text-muted-foreground">{hint}</p>
      {children}
    </section>
  );
}

function Tick({ name, label, checked }: { name: string; label: string; checked: boolean }) {
  return (
    <label className="flex h-12 items-center gap-2">
      <input
        type="checkbox"
        name={name}
        defaultChecked={checked}
        className="size-5 accent-primary"
      />
      {label}
    </label>
  );
}

export default async function SettingsPage() {
  const user = await requirePageRole('OWNER');
  const prisma = getPrisma();
  const [gym, plans, trainers, me, demo] = await Promise.all([
    currentGym(),
    prisma.membershipPlan.findMany({
      where: { gymId: user.gymId },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.user.findMany({
      where: { gymId: user.gymId, role: 'TRAINER', status: 'ACTIVE' },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, email: true, phone: true },
    }),
    prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { name: true, email: true },
    }),
    countDemoPeople(prisma, user.gymId),
  ]);
  const blank = { id: '', name: '', priceInr: null, durationDays: 30, includesPT: false };

  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="display text-4xl sm:text-5xl">Settings</h1>

      {demo > 0 && (
        <Section
          title="Demo people"
          hint={`${demo} invented members and trainers are still here for testing. Remove them before you use the app with real members. Your own login, real members, plans and dishes stay.`}
        >
          <ActionForm
            action={removeDemoAction}
            label="Remove demo people"
            variant="outline"
            confirm={`Remove ${demo} demo people and their fee records? This cannot be undone.`}
          />
        </Section>
      )}

      <Section title="Gym name" hint="Shown on every page and in WhatsApp messages.">
        <ActionForm action={saveGymAction} label="Save name">
          <Field id="gym-name" name="name" label="Name" defaultValue={gym.name} required />
        </ActionForm>
      </Section>

      <Section
        title="Membership plans"
        hint="These prices show on your home page and are used for fees. A new price applies from each member's next fee."
      >
        <ul className="divide-y">
          {[...plans, { ...blank, isActive: true }].map((p) => (
            <li
              key={p.id || `new-${plans.length}`}
              aria-label={p.name || 'New plan'}
              className="py-5 first:pt-0"
            >
              {!p.id && <h3 className="mb-3 font-semibold">Add a plan</h3>}
              <ActionForm
                action={savePlanAction}
                fields={{ id: p.id }}
                label={p.id ? 'Save plan' : 'Add plan'}
                variant={p.id ? 'outline' : 'default'}
                className="gap-4"
              >
                <Field
                  id={`plan-${p.id || 'new'}-name`}
                  name="name"
                  label="Plan"
                  defaultValue={p.name}
                  required
                />
                <Field
                  id={`plan-${p.id || 'new'}-priceInr`}
                  name="priceInr"
                  label="Price in ₹"
                  type="number"
                  min="1"
                  step="0.01"
                  defaultValue={p.priceInr?.toString() ?? ''}
                  required
                />
                <Field
                  id={`plan-${p.id || 'new'}-durationDays`}
                  name="durationDays"
                  label="Days"
                  type="number"
                  min="1"
                  defaultValue={p.durationDays}
                  required
                />
                <Tick name="includesPT" label="Personal training" checked={p.includesPT} />
                <Tick name="isActive" label="On sale" checked={p.isActive} />
              </ActionForm>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="Trainers"
        hint="Trainers sign in with their email and see only the members you give them."
      >
        <ul className="mb-6 divide-y">
          {trainers.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold">{t.name}</p>
                <p className="text-muted-foreground">
                  {t.email} · {t.phone}
                </p>
              </div>
              <ActionForm
                action={removeTrainerAction}
                fields={{ id: t.id }}
                label="Remove"
                variant="outline"
                confirm={`Stop ${t.name} from signing in? Their members will have no trainer.`}
              />
            </li>
          ))}
        </ul>
        <h3 className="mb-3 font-semibold">Add a trainer</h3>
        <ActionForm
          key={trainers.map((t) => t.id).join()}
          action={addTrainerAction}
          label="Add trainer"
          className="gap-4"
        >
          <Field id="trainer-name" name="name" label="Name" required />
          <Field
            id="trainer-email"
            name="email"
            label="Email"
            type="email"
            autoComplete="off"
            required
          />
          <Field
            id="trainer-phone"
            name="phone"
            label="Mobile number"
            type="tel"
            autoComplete="off"
            required
          />
          <Field
            id="trainer-password"
            name="password"
            label="Password for them"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
          />
        </ActionForm>
      </Section>

      <Section title="Your login" hint="Use your own email and a password only you know.">
        <ActionForm action={saveOwnLoginAction} label="Save login" className="gap-4">
          <Field id="own-name" name="name" label="Your name" defaultValue={me.name} required />
          <Field
            id="own-email"
            name="email"
            label="Email"
            type="email"
            defaultValue={me.email ?? ''}
            required
          />
          <Field
            id="own-current"
            name="current"
            label="Current password"
            type="password"
            autoComplete="current-password"
            required
          />
          <Field
            id="own-password"
            name="password"
            label="New password (optional)"
            type="password"
            autoComplete="new-password"
            minLength={10}
          />
        </ActionForm>
      </Section>
    </main>
  );
}
