'use client';

import { Share2 } from 'lucide-react';
import { useState } from 'react';
import background from '@/images/hero-tall.webp';
import { Button } from './ui/button';
import { FieldError } from './ui/field';

const WIDTH = 1080;
const HEIGHT = 1404;
const MARGIN = 80;

/** Writes text in the site's wide lettering, making it smaller until it fits the picture. */
function write(ctx: CanvasRenderingContext2D, text: string, y: number, size: number, weight = 800) {
  do {
    ctx.font = `${weight} expanded ${size}px "Archivo Variable", sans-serif`;
    size -= 4;
  } while (size > 28 && ctx.measureText(text).width > WIDTH - 2 * MARGIN);
  ctx.fillText(text, MARGIN, y);
}

async function drawCard(gymName: string, focus: string, exercises: number): Promise<File> {
  const image = new Image();
  image.src = background.src;
  await Promise.all([image.decode(), document.fonts.load('800 expanded 100px "Archivo Variable"')]);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No canvas');
  ctx.drawImage(image, 0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = '#ffffff';
  write(ctx, gymName, 130, 52);
  write(ctx, 'Workout', 320, 144);
  write(ctx, 'done.', 465, 144);
  ctx.fillStyle = '#f5c518';
  write(ctx, `${focus}, ${exercises} exercises`, 555, 46, 700);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.92));
  if (!blob) throw new Error('No picture');
  return new File([blob], 'workout-done.jpg', { type: 'image/jpeg' });
}

/** Makes a picture for WhatsApp Status or Instagram. It shows no body or food numbers. */
export function ShareWorkout(props: { gymName: string; focus: string; exercises: number }) {
  const [state, setState] = useState<'idle' | 'busy' | 'saved' | 'failed'>('idle');

  async function share() {
    setState('busy');
    try {
      const file = await drawCard(props.gymName, props.focus, props.exercises);
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        setState('idle');
        return;
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
      setState('saved');
    } catch (error) {
      const closed = error instanceof DOMException && error.name === 'AbortError';
      setState(closed ? 'idle' : 'failed');
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-stage p-4 text-white">
      <p className="mr-auto font-semibold">Show your friends</p>
      <Button
        onClick={() => void share()}
        disabled={state === 'busy'}
        className="bg-plate-yellow text-ink hover:bg-plate-yellow/90"
      >
        <Share2 aria-hidden className="size-4" />
        Share my workout
      </Button>
      <p role="status" className="w-full text-sm text-zinc-300 empty:hidden">
        {state === 'saved' && 'Picture saved. Add it to your WhatsApp Status or Instagram.'}
      </p>
      {state === 'failed' && <FieldError>The picture could not be made. Try again.</FieldError>}
    </div>
  );
}
