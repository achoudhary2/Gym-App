'use server';

import { getPrisma } from '@fitcore/db';
import { canSendAutomatically, MAX_ANNOUNCEMENT } from '@fitcore/messaging';
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { z } from 'zod';
import {
  addTrainer,
  assignTrainer,
  gymSchema,
  loginSchema,
  planSchema,
  removeDemoPeople,
  removeTrainer,
  saveGym,
  saveOwnLogin,
  savePlan,
  trainerSchema,
} from '@/lib/gym-settings';
import { type ActionResult, guarded, text } from '@/lib/guarded';
import { createAnnouncement, deliverQueued, markOpened, queueFeeRequest } from '@/lib/messages';
import type { Staff } from '@/lib/fees';

/** Checks the owner and the form, then saves and refreshes every page. */
async function save<T extends z.ZodType>(
  schema: T,
  form: FormData,
  run: (owner: Staff, data: z.infer<T>) => Promise<ActionResult>,
): Promise<ActionResult> {
  return guarded(['OWNER'], async (owner) => {
    const values = {
      ...Object.fromEntries(form),
      includesPT: form.has('includesPT'),
      isActive: form.has('isActive'),
    };
    const data = schema.safeParse(values);
    if (!data.success) return { error: data.error.issues[0]?.message ?? 'Check the form' };
    const result = await run(owner, data.data);
    revalidatePath('/', 'layout');
    return result;
  });
}

export async function saveGymAction(_: ActionResult, form: FormData) {
  return save(gymSchema, form, (owner, data) => saveGym(getPrisma(), owner, data));
}
export async function savePlanAction(_: ActionResult, form: FormData) {
  return save(planSchema, form, (owner, data) => savePlan(getPrisma(), owner, data));
}
export async function addTrainerAction(_: ActionResult, form: FormData) {
  return save(trainerSchema, form, (owner, data) => addTrainer(getPrisma(), owner, data));
}
export async function saveOwnLoginAction(_: ActionResult, form: FormData) {
  return save(loginSchema, form, (owner, data) => saveOwnLogin(getPrisma(), owner, data));
}
export async function removeTrainerAction(_: ActionResult, form: FormData) {
  return save(z.object({ id: z.string() }), form, (owner, { id }) =>
    removeTrainer(getPrisma(), owner, id),
  );
}
export async function assignTrainerAction(_: ActionResult, form: FormData) {
  const schema = z.object({ memberId: z.string(), trainerId: z.string() });
  return save(schema, form, (owner, d) =>
    assignTrainer(getPrisma(), owner, d.memberId, d.trainerId),
  );
}
export async function removeDemoAction(_: ActionResult, form: FormData) {
  return save(z.object({}), form, (owner) => removeDemoPeople(getPrisma(), owner));
}

export async function setAutoReminders(_: ActionResult, form: FormData): Promise<ActionResult> {
  return guarded(['OWNER'], async (owner) => {
    await getPrisma().gym.update({
      where: { id: owner.gymId },
      data: { autoFeeReminders: text(form, 'on') === 'true' },
    });
    revalidatePath('/admin');
    return {};
  });
}

const announcementSchema = z.object({
  id: z.uuid(),
  kind: z.enum(['NEWS', 'OFFER']),
  audience: z.enum(['ALL', 'FEE_DUE']),
  message: z
    .string()
    .trim()
    .min(5, 'Write your message first')
    .max(MAX_ANNOUNCEMENT, `Keep the message under ${MAX_ANNOUNCEMENT} characters`),
});

export async function announce(_: ActionResult, form: FormData): Promise<ActionResult> {
  return guarded(['OWNER'], async (owner) => {
    const data = announcementSchema.safeParse(Object.fromEntries(form));
    if (!data.success) return { error: data.error.issues[0]?.message ?? 'Check the form' };
    const automatic = canSendAutomatically();
    await createAnnouncement(getPrisma(), owner, data.data, !automatic);
    if (automatic) after(() => deliverQueued(getPrisma()));
    revalidatePath('/', 'layout');
    return { done: automatic ? 'Sending now' : 'Ready. Send it from the list below.' };
  });
}

export async function opened(id: string): Promise<void> {
  await guarded(['OWNER'], async (owner) => {
    if (typeof id === 'string') await markOpened(getPrisma(), owner, id);
    revalidatePath('/admin/announcements');
    return {};
  });
}

export async function sendFeeRequest(_: ActionResult, form: FormData): Promise<ActionResult> {
  return guarded(['OWNER'], async (owner) => {
    if (!canSendAutomatically()) return { error: 'WhatsApp is not connected yet' };
    const queued = await queueFeeRequest(getPrisma(), owner, text(form, 'memberId'));
    if (queued) await deliverQueued(getPrisma());
    revalidatePath('/admin');
    return queued ? {} : { error: 'Already sent today, or this fee is paid.' };
  });
}
