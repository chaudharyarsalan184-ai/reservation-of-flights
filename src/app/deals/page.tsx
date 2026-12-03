import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageHero, SectionTitle } from '@/components/content/blocks';
import { DealGrid, DealGridSkeleton, NoDealsMessage } from '@/components/fares/deal-cards';
import { Icon } from '@/components/ui/icon';
import { Card, CardGrid } from '@/components/ui/primitives';
import { DEAL_CATEGORIES, urls } from '@/lib/catalog';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Flight Deals: Cheap Fares Checked Daily',
  description:
    'Cheap flight deals from New York, Los Angeles, Chicago and Miami, checked against live fares every day. Every deal opens live search with the dates filled in.',
  path: urls.deals(),
});

const ICONS = {
  zap: 'zap',
  briefcase: 'briefcase',
  graduation: 'graduation',
  users: 'users',
  globe: 'globe',
  sun: 'sun',
} as const;

export default function DealsHubPage() {
  return (
    <>
      <PageHero
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Deals', href: urls.deals() },
        ]}
        title="Flight deals checked every day"
        summary="Our flight deals are the lowest round-trip economy fares we find when we check popular routes against live prices each day, for departures about two weeks, six weeks and three months ahead. Every deal shows when it was checked and opens live search with the same dates, so you can book the current fare."
      />
      <div className="container-wide flex flex-col gap-16 py-[clamp(2.5rem,2rem+3vw,5rem)]">
        <section aria-labelledby="categories">
          <SectionTitle id="categories">Browse deals by type</SectionTitle>
          <CardGrid preset="compact" className="mt-6">
            {DEAL_CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Card interactive className="relative flex h-full gap-3 p-5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-coral-50 text-coral-700">
                    <Icon name={ICONS[c.icon]} size={22} />
                  </span>
                  <span>
                    <Link
                      href={urls.dealCategory(c.slug)}
                      className="font-semibold after:absolute after:inset-0 hover:text-link"
                    >
                      {c.name}
                    </Link>
                    <span className="mt-0.5 block text-sm text-fg-muted">{c.short}</span>
                  </span>
                </Card>
              </li>
            ))}
          </CardGrid>
        </section>
        <section aria-labelledby="all-deals">
          <SectionTitle id="all-deals">Today&apos;s lowest fares</SectionTitle>
          <p className="mt-2 max-w-[72ch] text-fg-muted">
            Round-trip economy fares for one adult. Open a deal to see live prices for the same
            dates.
          </p>
          <div className="mt-6">
            <Suspense fallback={<DealGridSkeleton count={8} />}>
              <DealGrid
                showCategory
                empty={<NoDealsMessage text="We're re-checking today's fares." />}
              />
            </Suspense>
          </div>
        </section>
      </div>
    </>
  );
}
