import { getPrisma } from '@fitcore/db';
import { cache } from 'react';

/** The app serves one gym. Its name is shown everywhere and set by the owner. */
export const currentGym = cache(() =>
  getPrisma().gym.findFirstOrThrow({ orderBy: { createdAt: 'asc' } }),
);
