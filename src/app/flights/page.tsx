import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { airlineName } from '@content/airline-index';
import { ContentLayout, PageHero, SectionTitle } from '@/components/content/blocks';
import { FromPrice } from '@/components/fares/route-fares';
import { SearchWidget } from '@/components/search/search-widget';
import { Card } from '@/components/ui/primitives';
import { ORIGIN_CITIES, ROUTES, routeLabel, urls } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { formatDuration } from '@/lib/format';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Cheap Flights on Popular Routes: Deals, Flight Times & Airlines',
  description: `Compare ${ROUTES.length} popular flight routes from US cities to Europe, Asia, Latin America and across the US: checked fares, nonstop airlines, flight times and tips. Book with a real agent.`,
  path: urls.flights(),
});

export default function FlightsHubPage() {
  const byOrigin = ORIGIN_CITIES.map((c) => ({
    city: c,
    routes: ROUTES.filter((r) => r.from === c.slug),
  }));
  const originNames = ORIGIN_CITIES.slice(0, 5)
    .map((c) => c.name)
    .join(', ');
  return (
    <>
      <PageHero
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Flights', href: urls.flights() },
        ]}
        title="Cheap flights on popular routes"
        summary={`Route guides for ${ROUTES.length} of the busiest flights from ${originNames} and other US cities to Europe, Asia, Latin America and across the US. Each guide shows fares we checked recently, nonstop airlines, typical flight times and entry rules, so you can pick dates before searching live prices.`}
        aside={<SearchWidget />}
      />
      <ContentLayout>
        <nav aria-label="Departure cities" className="-mt-4">
          <ul className="flex flex-wrap gap-2">
            {byOrigin.map(({ city, routes }) => (
              <li key={city.slug}>
                <a
                  href={`#from-${city.slug}`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-sm font-semibold hover:border-border-strong hover:text-link"
                >
                  {city.name}
                  <span className="font-normal text-fg-subtle">{routes.length}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {byOrigin.map(({ city, routes }) => (
          <section
            key={city.slug}
            id={`from-${city.slug}`}
            aria-labelledby={`h-${city.slug}`}
            className="scroll-mt-28"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <SectionTitle id={`h-${city.slug}`}>Flights from {city.name}</SectionTitle>
              <Link
                href={urls.city(city.slug)}
                className="inline-flex min-h-11 items-center font-semibold text-link hover:underline"
              >
                {city.name} guide
              </Link>
            </div>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {routes.map((r) => {
                const rc = content.route(r.slug);
                return (
                  <li key={r.slug}>
                    <Card interactive className="relative flex h-full flex-col p-5">
                      <p className="font-mono text-sm font-bold text-link">
                        {r.fromIata} → {r.toIata}
                      </p>
                      <Link
                        href={urls.route(r.slug)}
                        className="mt-1 font-display text-lg font-bold after:absolute after:inset-0 hover:text-link"
                      >
                        {routeLabel(r)}
                      </Link>
                      <p className="mt-2 flex-1 text-sm text-fg-muted">
                        {rc?.nonstop.available && rc.nonstop.typicalMinutes
                          ? `Nonstop about ${formatDuration(rc.nonstop.typicalMinutes.outbound)} · ${rc.nonstop.airlines.slice(0, 3).map(airlineName).join(', ')}`
                          : 'Connecting flights'}
                      </p>
                      <Suspense fallback={null}>
                        <FromPrice route={r.slug} className="mt-3 block" />
                      </Suspense>
                    </Card>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </ContentLayout>
    </>
  );
}
