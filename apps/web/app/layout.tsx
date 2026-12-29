import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { currentGym } from '@/lib/gym';
import './globals.css';

export const dynamic = 'force-dynamic'; // the gym's name comes from the database

const DESCRIPTION =
  'Join the gym and get a workout and an Indian meal plan for every day, built around you.';

export async function generateMetadata(): Promise<Metadata> {
  const { name } = await currentGym();
  return {
    metadataBase: new URL(process.env.APP_BASE_URL || 'http://localhost:3000'),
    title: { default: name, template: `%s · ${name}` },
    description: DESCRIPTION,
    openGraph: { title: name, description: DESCRIPTION, siteName: name, type: 'website' },
    twitter: { card: 'summary_large_image' },
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html data-scroll-behavior="smooth" lang="en">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
