import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { airlineName } from '@content/airline-index';
import { ContentLayout, PageHero, RelatedLinks, SectionTitle } from '@/components/content/blocks';
import { FromPrice } from '@/components/fares/route-fares';
import { QuickSearchForm } from '@/components/search/quick-search-form';
import { Card } from '@/components/ui/primitives';
import {
  DESTINATION_CITIES,
  ORIGIN_CITIES,
  ROUTES,
  cityName,
  routeLabel,
  urls,
} from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { formatDuration } from '@/lib/format';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Cheap Flights: Popular Routes & Flight Times',
  description:
    'Compare flights on popular routes from New York, Los Angeles, Chicago and Miami. See flight times, nonstop airlines and current fares, then book with a real agent.',
  path: urls.flights(),
});

export default function FlightsHubPage() {
  const byOrigin = ORIGIN_CITIES.map((c) => ({
    city: c,
    routes: ROUTES.filter((r) => r.from === c.slug),
  }));
  return (
    <>
      <PageHero
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Flights', href: urls.flights() },
        ]}
        title="Cheap flights on popular routes"
        summary={`Compare flights on ${ROUTES.length} popular routes from New York, Los Angeles, Chicago and Miami to cities across the US, Europe, Asia and Latin America. Each route guide shows typical nonstop flight times, the airlines that fly it, recently checked fares and entry rules, so you can choose dates before searching live prices.`}
        aside={<QuickSearchForm />}
      />
      <ContentLayout>
        {byOrigin.map(({ city, routes }) => (
          <section key={city.slug} aria-labelledby={`from-${city.slug}`}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <SectionTitle id={`from-${city.slug}`}>Flights from {city.name}</SectionTitle>
              <Link
                href={urls.fromCity(city.slug)}
                className="inline-flex min-h-11 items-center font-semibold text-link hover:underline"
              >
                All flights from {city.name}
              </Link>
            </div>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {routes.map((r) => {
                const rc = content.route(r.slug);
                return (
                  <li key={r.slug}>
                    <Card interactive className="relative flex h-full flex-col p-5">
                      <p className="text-sm font-semibold text-primary">
                        {r.fromIata} → {r.toIata}
                      </p>
                      <Link
                        href={urls.route(r.slug)}
                        className="mt-1 font-display text-lg font-bold after:absolute after:inset-0 hover:text-primary"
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
        <RelatedLinks
          id="to-cities"
          title="Flights to popular destinations"
          links={DESTINATION_CITIES.map((c) => ({
            label: `Flights to ${cityName(c.slug)}`,
            href: urls.toCity(c.slug),
            icon: 'landing' as const,
          }))}
        />
      </ContentLayout>
    </>
  );
}
