import { AccessError, requireRole } from './require-role';

export type ActionResult = { error?: string; done?: string };

/** Runs a change for a signed-in person, turning access problems into a message. */
export async function guarded(
  roles: Parameters<typeof requireRole>,
  run: (user: Awaited<ReturnType<typeof requireRole>>) => Promise<ActionResult>,
): Promise<ActionResult> {
  try {
    return await run(await requireRole(...roles));
  } catch (error) {
    if (error instanceof AccessError) return { error: error.message };
    throw error;
  }
}

export const text = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
};
