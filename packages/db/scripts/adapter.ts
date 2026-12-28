import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import type { SqlMigrationAwareDriverAdapterFactory } from '@prisma/driver-adapter-utils';
import pg from 'pg';

const INTERNAL_CHAR = 18; // Postgres "char", used in system catalogs
const BPCHAR = 1042;

type Callback = (error: Error | null, result?: pg.QueryResult) => void;

/** adapter-pg has no mapping for "char", which the schema engine reads from system catalogs. */
class CatalogClient extends pg.Client {
  // @ts-expect-error pg's overloads cannot be restated here; arguments pass through unchanged.
  override query(...args: unknown[]) {
    const last = args.at(-1);
    if (typeof last === 'function') {
      args[args.length - 1] = (error: Error | null, result?: pg.QueryResult) => {
        for (const field of result?.fields ?? []) {
          if (field.dataTypeID === INTERNAL_CHAR) field.dataTypeID = BPCHAR;
        }
        (last as Callback)(error, result);
      };
    }
    return (super.query as (...a: unknown[]) => unknown).apply(this, args);
  }
}

export function shadowUrl(connectionString: string, database: string) {
  const url = new URL(connectionString);
  url.pathname = `/${database}`;
  return url.toString();
}

export function migrationAdapter(connectionString: string): SqlMigrationAwareDriverAdapterFactory {
  const factory = (url: string) => {
    // The cast covers only the overloads that CatalogClient.query does not restate.
    const Client = CatalogClient as unknown as typeof pg.Client;
    const config: pg.PoolConfig = { connectionString: url, Client };
    return new PrismaPg(config);
  };
  const main = factory(connectionString);
  return {
    provider: main.provider,
    adapterName: main.adapterName,
    connect: () => main.connect(),
    // adapter-pg's own version sets `database` next to the connection string, but the string wins,
    // so it would replay migrations on the real database. Address the shadow database explicitly.
    async connectToShadowDb() {
      const database = `prisma_migrate_shadow_db_${randomUUID()}`;
      const admin = await main.connect();
      await admin.executeScript(`CREATE DATABASE "${database}"`);
      const shadow = await factory(shadowUrl(connectionString, database)).connect();
      const close = shadow.dispose.bind(shadow);
      shadow.dispose = async () => {
        await close();
        await admin.executeScript(`DROP DATABASE "${database}"`);
        await admin.dispose();
      };
      return shadow;
    },
  };
}
