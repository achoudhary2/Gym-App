import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export interface Plate {
  color: 'red' | 'blue' | 'yellow' | 'green';
  /** Width in percent of the sleeve. */
  width: number;
}

const COLOR = {
  red: 'bg-plate-red',
  blue: 'bg-plate-blue',
  yellow: 'bg-plate-yellow',
  green: 'bg-plate-green',
};
const HEIGHT = ['h-full', 'h-[88%]', 'h-[74%]', 'h-[60%]', 'h-[46%]', 'h-[34%]'];

/** One loaded end of a barbell. Decorative: the numbers it stands for are always shown as text. */
export function Barbell({ plates, className }: { plates: Plate[]; className?: string }) {
  return (
    <div aria-hidden className={cn('relative flex items-center overflow-hidden', className)}>
      <div className="absolute inset-x-0 h-[9%] bg-linear-to-b from-zinc-300 via-zinc-100 to-zinc-500" />
      <div className="relative h-[24%] w-3 shrink-0 rounded-sm bg-zinc-400" />
      <div className="relative flex h-full min-w-0 flex-1 items-center gap-1">
        {plates.map((plate, i) => (
          <div
            key={i}
            className={cn(
              'plate rounded-md',
              COLOR[plate.color],
              HEIGHT[Math.min(i, HEIGHT.length - 1)],
            )}
            style={{ width: `${plate.width}%`, '--i': i } as CSSProperties}
          />
        ))}
        <div className="h-[20%] w-4 shrink-0 rounded-sm bg-zinc-500" />
      </div>
    </div>
  );
}
