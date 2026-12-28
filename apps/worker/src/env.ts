import { parseEnv } from '@fitcore/shared';
import { z } from 'zod';

const schema = z.object({ REDIS_URL: z.url({ protocol: /^rediss?$/ }) });

export const readEnv = (env: Record<string, string | undefined> = process.env) =>
  parseEnv(schema, env);
