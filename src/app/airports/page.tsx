import type { Metadata } from 'next';
import Link from 'next/link';
import { ContentLayout, PageHero, SectionTitle } from '@/components/content/blocks';
import { Card } from '@/components/ui/primitives';
import { AIRPORTS, airportCityName, urls } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { pageMetadata } from '@/lib/seo/metadata';
import type { AirportRegion } from '@content/catalog';

export const metadata: Metadata = pageMetadata({
  title: 'Airport Guides: Terminals, Transport & Tips',
  description:
    'Guides to major airports in the US, Europe, Asia and the Middle East: terminals, airlines, lounges and the best way into the city. Plan your trip before you fly.',
  path: urls.airports(),
});

const REGIONS: { id: AirportRegion; title: string }[] = [
  { id: 'north-america', title: 'United States airports' },
  { id: 'latin-america', title: 'Mexico and Caribbean airports' },
  { id: 'europe', title: 'European airports' },
  { id: 'middle-east', title: 'Middle East airports' },
  { id: 'asia', title: 'Asian airports' },
];

export default function AirportsHubPage() {
  return (
    <>
      <PageHero
        tone="subtle"
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Airports', href: urls.airports() },
        ]}
        title="Airport guides"
        summary={`Our ${AIRPORTS.length} airport guides cover the terminals each airline uses, how to get into the city by train, bus or taxi, lounges, facilities and practical tips. Each guide links to the airport's official website so you can confirm details that change, such as terminal moves and transport fares.`}
      />
      <ContentLayout>
        {REGIONS.map(({ id, title }) => {
          const list = AIRPORTS.filter((a) => a.region === id);
          if (!list.length) return null;
          return (
            <section key={id} aria-labelledby={`region-${id}`}>
              <SectionTitle id={`region-${id}`}>{title}</SectionTitle>
              <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((a) => {
                  const c = content.airport(a.iata);
                  return (
                    <li key={a.iata}>
                      <Card interactive className="relative flex h-full flex-col p-5">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-mono text-sm font-bold text-primary">{a.iata}</span>
                          <span className="text-sm text-fg-muted">{airportCityName(a.iata)}</span>
                        </div>
                        <Link
                          href={urls.airport(a.slug)}
                          className="mt-2 font-display text-lg font-bold after:absolute after:inset-0 hover:text-primary"
                        >
                          {a.name}
                        </Link>
                        {c ? (
                          <p className="mt-2 line-clamp-3 text-sm text-fg-muted">{c.summary}</p>
                        ) : null}
                      </Card>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </ContentLayout>
    </>
  );
}
