import path from 'node:path';
import type { NextConfig } from 'next';

const config: NextConfig = {
  agentRules: false,
  transpilePackages: [
    '@fitcore/ai',
    '@fitcore/core',
    '@fitcore/db',
    '@fitcore/messaging',
    '@fitcore/shared',
  ],
  serverExternalPackages: ['@prisma/client', '@prisma/adapter-pg', 'pg'],
  turbopack: { root: path.join(import.meta.dirname, '../..') },
};

export default config;
