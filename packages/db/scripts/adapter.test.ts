import { expect, it } from 'vitest';
import { shadowUrl } from './adapter';

it('points the shadow connection at another database and keeps everything else', () => {
  expect(shadowUrl('postgresql://u:p%40ss@db.local:5433/fitcore?sslmode=require', 'shadow')).toBe(
    'postgresql://u:p%40ss@db.local:5433/shadow?sslmode=require',
  );
});
