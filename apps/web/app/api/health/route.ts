import { getPrisma } from '@fitcore/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await getPrisma().$queryRaw`SELECT 1`;
    return Response.json({ status: 'ok' });
  } catch (error) {
    console.error('[health] database check failed', error);
    return Response.json({ status: 'unavailable' }, { status: 503 });
  }
}
