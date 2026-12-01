import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ContentLayout,
  ContentSections,
  FaqList,
  PageHero,
  RelatedLinks,
  SectionTitle,
} from '@/components/content/blocks';
import { Markdown } from '@/components/content/markdown';
import { Icon } from '@/components/ui/icon';
import { Card, FactList } from '@/components/ui/primitives';
import {
  AIRLINES,
  ROUTES,
  airportCityName,
  getAirportByIata,
  routeLabel,
  urls,
} from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { JsonLd } from '@/components/seo/json-ld';
import { airlineLd, withContext } from '@/lib/seo/schema';
import { pageMetadata } from '@/lib/seo/metadata';

export const generateStaticParams = () => AIRLINES.map((a) => ({ slug: a.slug }));

type Props = { params: Promise<{ slug: string }> };
const find = (slug: string) => AIRLINES.find((a) => a.slug === slug) ?? null;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = find((await params).slug);
  if (!a) return {};
  return pageMetadata({
    title: `${a.name} (${a.iata}): Flights, Baggage & Cabins`,
    description: content.airline(a.slug)?.summary ?? `${a.name} flights and travel information.`,
    path: urls.airline(a.slug),
  });
}

export default async function AirlinePage({ params }: Props) {
  const a = find((await params).slug);
  if (!a) notFound();
  const c = content.airline(a.slug);
  if (!c) notFound();
  const routes = ROUTES.filter((r) => content.route(r.slug)?.nonstop.airlines.includes(a.iata));

  return (
    <>
      <JsonLd
        data={withContext(
          airlineLd({
            name: a.name,
            iata: a.iata,
            url: urls.airline(a.slug),
            description: c.summary,
            website: c.facts.website,
          }),
        )}
      />
      <PageHero
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Airlines', href: urls.airlines() },
          { label: a.name, href: urls.airline(a.slug) },
        ]}
        eyebrow={`${c.facts.iata} · ${c.facts.alliance === 'None' ? 'No alliance' : c.facts.alliance}`}
        title={`${a.name} flights and travel guide`}
        summary={c.summary}
        updated={c.updated}
      />
      <ContentLayout>
        <section aria-labelledby="facts">
          <SectionTitle id="facts">{a.name} key facts</SectionTitle>
          <FactList
            className="mt-6"
            columns={2}
            facts={[
              {
                label: 'IATA / ICAO code',
                value: `${c.facts.iata} / ${c.facts.icao}`,
                icon: 'tag',
              },
              { label: 'Alliance', value: c.facts.alliance, icon: 'globe' },
              {
                label: 'Main hubs',
                value: (
                  <span className="flex flex-wrap gap-x-2">
                    {c.facts.hubs.map((h, i) => {
                      const ap = getAirportByIata(h);
                      const text = `${airportCityName(h)} (${h})${i < c.facts.hubs.length - 1 ? ',' : ''}`;
                      return ap ? (
                        <Link
                          key={h}
                          href={urls.airport(ap.slug)}
                          className="text-link hover:underline"
                        >
                          {text}
                        </Link>
                      ) : (
                        <span key={h}>{text}</span>
                      );
                    })}
                  </span>
                ),
                icon: 'building',
              },
              { label: 'Headquarters', value: c.facts.headquarters, icon: 'map-pin' },
              { label: 'Loyalty program', value: c.facts.loyaltyProgram, icon: 'sparkles' },
              {
                label: 'Official website',
                value: (
                  <a href={c.facts.website} rel="noopener" className="text-link hover:underline">
                    {new URL(c.facts.website).hostname.replace(/^www\./, '')}
                  </a>
                ),
                icon: 'external-link',
              },
            ]}
          />
        </section>

        <section aria-labelledby="overview">
          <SectionTitle id="overview">About {a.name}</SectionTitle>
          <Markdown text={c.overview} className="mt-4 max-w-[72ch]" />
        </section>

        <section aria-labelledby="cabins">
          <SectionTitle id="cabins">What cabins does {a.name} offer?</SectionTitle>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {c.cabins.map((cab) => (
              <Card key={cab.name} className="p-5">
                <h3 className="font-display text-base font-bold">{cab.name}</h3>
                <p className="mt-1 text-[0.9375rem] text-fg-muted">{cab.description}</p>
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="baggage">
          <SectionTitle id="baggage">What is {a.name}&apos;s baggage allowance?</SectionTitle>
          <Markdown text={c.baggage.summary} className="mt-4 max-w-[72ch]" />
          <a
            href={c.baggage.source}
            rel="noopener"
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-semibold text-link hover:underline"
          >
            Official {a.name} baggage rules <Icon name="external-link" size={16} />
          </a>
        </section>

        <ContentSections sections={c.sections} idPrefix="airline" />
        <FaqList faqs={c.faqs} />
        <RelatedLinks
          id="routes"
          title={`Routes ${a.name} flies nonstop`}
          links={routes.map((r) => ({
            label: routeLabel(r),
            href: urls.route(r.slug),
            meta: `${r.fromIata} → ${r.toIata}`,
          }))}
        />
      </ContentLayout>
    </>
  );
}
