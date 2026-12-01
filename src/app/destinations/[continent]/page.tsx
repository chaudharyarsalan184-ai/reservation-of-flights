import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ContentLayout,
  ContentSections,
  FaqList,
  PageHero,
  SectionTitle,
} from '@/components/content/blocks';
import { CityCards } from '@/components/content/destination-cards';
import { Markdown } from '@/components/content/markdown';
import { Card } from '@/components/ui/primitives';
import { CITIES, CONTINENTS, COUNTRIES, getContinent, urls } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { JsonLd } from '@/components/seo/json-ld';
import { destinationLd, withContext } from '@/lib/seo/schema';
import { pageMetadata } from '@/lib/seo/metadata';

export const generateStaticParams = () => CONTINENTS.map((c) => ({ continent: c.slug }));

type Props = { params: Promise<{ continent: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const continent = getContinent((await params).continent);
  if (!continent) return {};
  return pageMetadata({
    title: `${continent.name} Travel Guide & Flights`,
    description:
      content.continent(continent.slug)?.summary ??
      `Travel guides and flights to ${continent.name}.`,
    path: urls.continent(continent.slug),
  });
}

export default async function ContinentPage({ params }: Props) {
  const continent = getContinent((await params).continent);
  if (!continent) notFound();
  const c = content.continent(continent.slug);
  if (!c) notFound();
  const countries = COUNTRIES.filter((co) => co.continent === continent.slug);
  const cities = CITIES.filter((ci) => countries.some((co) => co.slug === ci.country));

  return (
    <>
      <JsonLd
        data={withContext(
          destinationLd({
            kind: 'Continent',
            name: continent.name,
            url: urls.continent(continent.slug),
            description: c.summary,
          }),
        )}
      />
      <PageHero
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Destinations', href: urls.destinations() },
          { label: continent.name, href: urls.continent(continent.slug) },
        ]}
        title={`${continent.name} travel guide`}
        summary={c.summary}
        updated={c.updated}
      />
      <ContentLayout>
        <section aria-labelledby="overview">
          <SectionTitle id="overview">Why visit {continent.name}?</SectionTitle>
          <Markdown text={c.overview} className="mt-4 max-w-[72ch]" />
        </section>
        <section aria-labelledby="countries">
          <SectionTitle id="countries">Countries in our {continent.name} guide</SectionTitle>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {countries.map((co) => {
              const cc = content.country(co.slug);
              return (
                <li key={co.slug}>
                  <Card interactive className="relative h-full p-5">
                    <Link
                      href={urls.country(co.slug)}
                      className="font-display text-lg font-bold after:absolute after:inset-0 hover:text-primary"
                    >
                      {co.name}
                    </Link>
                    {cc ? (
                      <p className="mt-2 line-clamp-3 text-sm text-fg-muted">{cc.summary}</p>
                    ) : null}
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
        <section aria-labelledby="cities">
          <SectionTitle id="cities">Cities in {continent.name}</SectionTitle>
          <CityCards cities={cities} />
        </section>
        <ContentSections sections={c.sections} idPrefix="continent" />
        <FaqList faqs={c.faqs} />
      </ContentLayout>
    </>
  );
}
