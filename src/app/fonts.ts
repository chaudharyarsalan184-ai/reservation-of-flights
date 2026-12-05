import localFont from 'next/font/local';

// Variable fonts vendored in assets/fonts (SIL Open Font License, see the LICENSE files there),
// so builds never depend on reaching Google Fonts. next/font self-hosts them from /_next/static
// and generates size-adjusted fallbacks, which prevents layout shift while the font loads.
// Preloaded: tested without preloading (Phase 7) and the late swap re-wrapped headings on mobile
// (CLS 0.15) without improving LCP, so preloading stays.
export const inter = localFont({
  src: '../../assets/fonts/inter-latin-wght-normal.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-inter',
  adjustFontFallback: 'Arial',
});

export const jakarta = localFont({
  src: '../../assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2',
  weight: '200 800',
  style: 'normal',
  display: 'swap',
  variable: '--font-jakarta',
  adjustFontFallback: 'Arial',
});
