import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import weights from '@/images/weights.webp';
import { currentGym } from '@/lib/gym';

/** Sign-in form next to a gym picture: above it on phones, beside it on wider screens. */
export async function SignInFrame({ children }: { children: ReactNode }) {
  const { name } = await currentGym();
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-background lg:grid-cols-2 lg:grid-rows-1">
      <div className="relative h-60 overflow-hidden bg-stage text-white sm:h-64 lg:h-auto">
        <Image
          src={weights}
          alt=""
          fill
          preload
          placeholder="blur"
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover object-[40%_60%]"
        />
        <Link href="/" className="display absolute top-5 left-5 rounded-sm text-2xl">
          {name}
        </Link>
      </div>
      <main className="mx-auto flex w-full max-w-md flex-col px-6 py-10 lg:justify-center">
        {children}
      </main>
    </div>
  );
}
