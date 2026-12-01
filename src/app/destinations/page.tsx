import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero, SectionTitle } from '@/components/content/blocks';
import { CityCards } from '@/components/content/destination-cards';
import { CITIES, CONTINENTS, COUNTRIES, urls } from '@/lib/catalog';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Travel Destinations: City & Country Guides',
  description:
    'Travel guides to cities and countries in North America, Europe, Asia, South America and Oceania: best time to visit, weather, sights, airports and flights.',
  path: urls.destinations(),
});

export default function DestinationsHubPage() {
  return (
    <>
      <PageHero
        tone="subtle"
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Destinations', href: urls.destinations() },
        ]}
        title="Travel destinations"
        summary={`Explore ${CITIES.length} city guides across ${COUNTRIES.length} countries and territories on ${CONTINENTS.length} continents. Each guide covers the best time to visit, average weather by month, top sights, the nearest airports, getting around and typical costs, with links to flights from major US cities.`}
      />
      <div className="container-wide flex flex-col gap-16 py-[clamp(2.5rem,2rem+3vw,5rem)]">
        {CONTINENTS.map((continent) => {
          const countries = COUNTRIES.filter((c) => c.continent === continent.slug);
          const cities = CITIES.filter((c) => countries.some((co) => co.slug === c.country));
          return (
            <section key={continent.slug} aria-labelledby={`c-${continent.slug}`}>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <SectionTitle id={`c-${continent.slug}`}>{continent.name}</SectionTitle>
                <Link
                  href={urls.continent(continent.slug)}
                  className="inline-flex min-h-11 items-center font-semibold text-link hover:underline"
                >
                  {continent.name} travel guide
                </Link>
              </div>
              <ul className="mt-3 flex flex-wrap gap-x-4 text-sm">
                {countries.map((co) => (
                  <li key={co.slug}>
                    <Link
                      href={urls.country(co.slug)}
                      className="inline-flex min-h-11 items-center text-fg-muted hover:text-link"
                    >
                      {co.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <CityCards cities={cities} />
            </section>
          );
        })}
      </div>
    </>
  );
}
