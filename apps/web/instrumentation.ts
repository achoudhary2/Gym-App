const EVERY_MS = 5 * 60_000;

/** Starts the WhatsApp timer with the web app, so no separate worker is needed. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { getPrisma } = await import('@fitcore/db');
  const { runMessages } = await import('./lib/messages');
  const run = () =>
    runMessages(getPrisma()).catch((error: unknown) =>
      console.error('[messages]', error instanceof Error ? error.message : error),
    );
  void run();
  setInterval(run, EVERY_MS).unref();
}
