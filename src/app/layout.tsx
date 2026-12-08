import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { IconSprite } from '@/components/ui/icon-sprite';
import { JsonLd } from '@/components/seo/json-ld';
import { organization, website } from '@/lib/seo/schema';
import { serverEnv } from '@/lib/env.server';
import { SITE } from '@/lib/site';
import { inter, jakarta } from './fonts';
import '@/styles/globals.css';

const GTM_IDS = ['GTM-PJZDGB6R', 'GTM-W7FPPV6B'];

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} | Cheap Flights & Airline Tickets`,
    template: `%s | ${SITE.name}`,
  },
  description:
    'Compare cheap flights from hundreds of airlines, find flight deals and book with support from real travel agents.',
  applicationName: SITE.name,
  // Until launch (ALLOW_INDEXING=true) every page is noindex so staging never gets indexed.
  robots: serverEnv.allowIndexing ? { index: true, follow: true } : { index: false, follow: false },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: '#0b1b33',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-US" className={`${inter.variable} ${jakarta.variable}`}>
      <head>
        {/* Google Tag Manager (also used for Google Search Console verification) */}
        {GTM_IDS.map((id) => (
          <script key={id} async src={`https://www.googletagmanager.com/gtm.js?id=${id}`} />
        ))}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());",
          }}
        />
      </head>
      <body className="flex min-h-dvh flex-col">
        <IconSprite />
        <JsonLd data={[organization(), website()]} />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-lg focus:bg-surface focus:px-4 focus:py-3 focus:font-semibold focus:shadow-raised"
        >
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
