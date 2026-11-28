import type { Metadata } from 'next';
import { DM_Sans, Fredoka } from 'next/font/google';
import './globals.css';

const fredoka = Fredoka({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-fredoka',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Syncra — Unified Academic Workspace',
  description: 'Academic deadlines, Outlook & Teams feed, and AI daily briefing.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${dmSans.variable} ${fredoka.variable}`}>
      <body
        className={`${dmSans.className} bg-[#090712] text-slate-100 antialiased selection:bg-pink-500/30 selection:text-pink-100`}
      >
        {children}
      </body>
    </html>
  );
}