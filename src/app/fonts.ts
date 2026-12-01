import { Inter, Plus_Jakarta_Sans } from 'next/font/google';

// Downloaded at build time and self-hosted from /_next/static (no runtime Google requests).
// size-adjusted fallbacks prevent layout shift while the font loads.
export const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  weight: ['600', '700', '800'],
  variable: '--font-jakarta',
});
