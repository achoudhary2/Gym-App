import path from 'node:path';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(import.meta.dirname) } },
  // *.db.test.ts need a database and run through `pnpm test:e2e`.
  test: { exclude: [...configDefaults.exclude, '**/*.db.test.ts'] },
});
