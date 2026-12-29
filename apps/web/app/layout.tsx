import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'FitCore Gym',
  description: 'Workouts, meals and membership in one place.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html data-scroll-behavior="smooth" lang="en">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
