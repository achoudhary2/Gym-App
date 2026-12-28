// Creates and applies Prisma migrations with the WebAssembly schema engine from npm.
// `prisma migrate` does the same job but downloads a native engine from binaries.prisma.sh, which
// is not available through Nexus. Files and history are standard, so `prisma migrate deploy` works
// on the same folder wherever that download is allowed.
//
//   migrate.ts deploy          apply pending migrations
//   migrate.ts dev <name>      write a migration from schema changes, then apply it
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { bindMigrationAwareSqlAdapterFactory } from '@prisma/driver-adapter-utils';
import { SchemaEngine } from '@prisma/schema-engine-wasm';
import { migrationAdapter } from './adapter';

const prismaDir = path.join(import.meta.dirname, '../prisma');
const migrationsDir = path.join(prismaDir, 'migrations');
const lockPath = path.join(migrationsDir, 'migration_lock.toml');
const schemaPath = path.join(prismaDir, 'schema.prisma');
const schema = readFileSync(schemaPath, 'utf8');
const filters = { externalTables: [], externalEnums: [] };

const [command, name] = process.argv.slice(2);
if (command !== 'deploy' && !(command === 'dev' && name && /^[a-z0-9_]+$/.test(name))) {
  console.error('Usage: migrate deploy | migrate dev <name_in_snake_case>');
  process.exit(1);
}
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is not set');

function migrationsList() {
  mkdirSync(migrationsDir, { recursive: true });
  const directories = readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  return {
    baseDir: migrationsDir,
    lockfile: {
      path: 'migration_lock.toml',
      content: existsSync(lockPath) ? readFileSync(lockPath, 'utf8') : null,
    },
    shadowDbInitScript: '',
    migrationDirectories: directories.map((dir) => ({
      path: dir,
      migrationFile: {
        path: 'migration.sql',
        content: {
          tag: 'ok' as const,
          value: readFileSync(path.join(migrationsDir, dir, 'migration.sql'), 'utf8'),
        },
      },
    })),
  };
}

const engine = await SchemaEngine.new(
  { datamodels: [[schemaPath, schema]] },
  () => {},
  bindMigrationAwareSqlAdapterFactory(migrationAdapter(connectionString)),
);

if (command === 'dev' && name) {
  const { action } = await engine.devDiagnostic({ migrationsList: migrationsList(), filters });
  if (action.tag === 'reset') {
    // Never reset automatically: that would delete data.
    throw new Error(`Database and migrations have diverged: ${action.reason}`);
  }
  await engine.applyMigrations({ migrationsList: migrationsList(), filters });
  const created = await engine.createMigration({
    draft: false,
    migrationName: name,
    migrationsList: migrationsList(),
    schema: { files: [{ path: schemaPath, content: schema }] },
    filters,
  });
  if (created.migrationScript?.trim()) {
    const dir = path.join(migrationsDir, created.generatedMigrationName);
    mkdirSync(dir);
    writeFileSync(path.join(dir, 'migration.sql'), created.migrationScript);
    if (!existsSync(lockPath)) writeFileSync(lockPath, `provider = "${created.connectorType}"\n`);
    console.log(`Created ${created.generatedMigrationName}`);
  } else {
    console.log('Schema unchanged, no migration created');
  }
}

const { appliedMigrationNames } = await engine.applyMigrations({
  migrationsList: migrationsList(),
  filters,
});
console.log(
  appliedMigrationNames.length ? `Applied: ${appliedMigrationNames.join(', ')}` : 'Up to date',
);
process.exit(0);
