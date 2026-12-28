import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';

export function createPrisma(connectionString: string | undefined = process.env.DATABASE_URL) {
  if (!connectionString) throw new Error('DATABASE_URL is not set');
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

const globalStore = globalThis as { fitcorePrisma?: PrismaClient };

/** Shared client, created on first use and kept across hot reloads in development. */
export function getPrisma(): PrismaClient {
  return (globalStore.fitcorePrisma ??= createPrisma());
}
