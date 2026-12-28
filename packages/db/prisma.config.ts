import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx src/seed/index.ts' },
  // Not env(): `prisma generate` must work without a database URL.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
