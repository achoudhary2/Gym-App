import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { currentGym } from '@/lib/gym';
import './globals.css';

export const dynamic = 'force-dynamic'; // the gym's name comes from the database

export async function generateMetadata(): Promise<Metadata> {
  const { name } = await currentGym();
  return {
    title: { default: name, template: `%s · ${name}` },
    description: 'Workouts, meals and membership in one place.',
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html data-scroll-behavior="smooth" lang="en">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
