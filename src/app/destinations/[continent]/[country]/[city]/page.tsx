import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import {
  ContentLayout,
  FaqList,
  PageHero,
  RelatedLinks,
  SectionTitle,
  TipList,
} from '@/components/content/blocks';
import { CityVisual } from '@/components/content/city-visual';
import { Markdown } from '@/components/content/markdown';
import { FromPrice } from '@/components/fares/route-fares';
import { SearchWidget } from '@/components/search/search-widget';
import { Icon } from '@/components/ui/icon';
import { Card } from '@/components/ui/primitives';
import {
  CITIES,
  airportCityName,
  getAirportByIata,
  getCity,
  getContinent,
  getCountry,
  routeLabel,
  urls,
} from '@/lib/catalog';
import type { CityContent } from '@/lib/content/schema';
import { content } from '@/lib/content/load.server';
import { routesForCity } from '@/lib/routes-data';
import { pageMetadata } from '@/lib/seo/metadata';
import { JsonLd } from '@/components/seo/json-ld';
import { destinationLd, withContext } from '@/lib/seo/schema';
import { CITY_GEO } from '@content/city-geo';
import { AIRPORT_INDEX } from '@content/airport-index';

export const generateStaticParams = () =>
  CITIES.map((c) => {
    const country = getCountry(c.country)!;
    return { continent: country.continent, country: country.slug, city: c.slug };
  });

type Props = { params: Promise<{ continent: string; country: string; city: string }> };

async function resolve(params: Props['params']) {
  const p = await params;
  const city = getCity(p.city);
  const country = city ? getCountry(city.country) : null;
  if (!city || !country || country.slug !== p.country || country.continent !== p.continent)
    return null;
  return { city, country, continent: getContinent(country.continent)! };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await resolve(params);
  if (!r) return {};
  return pageMetadata({
    title: `${r.city.name} Travel Guide: Best Time to Visit`,
    description: content.city(r.city.slug)?.summary ?? `${r.city.name} travel guide.`,
    path: urls.city(r.city.slug),
  });
}

function ClimateTable({ climate, city }: { climate: CityContent['climate']; city: string }) {
  const min = Math.min(...climate.months.map((m) => m.lowF));
  const max = Math.max(...climate.months.map((m) => m.highF));
  const pct = (f: number) => ((f - min) / (max - min || 1)) * 100;
  const hasRain = climate.months.some((m) => m.rainyDays !== undefined);
  return (
    <div className="relative overflow-x-auto rounded-[var(--radius-card)] border border-border bg-surface">
      <table className="w-full min-w-[30rem] text-left text-[0.9375rem]">
        <caption className="px-5 pt-5 pb-3 text-left text-sm text-fg-muted">
          Average monthly temperatures in {city} (°F). {climate.source}.
        </caption>
        <thead className="border-y border-border bg-bg-subtle text-sm text-fg-muted">
          <tr>
            <th scope="col" className="px-5 py-3 font-semibold">
              Month
            </th>
            <th scope="col" className="px-5 py-3 font-semibold">
              High
            </th>
            <th scope="col" className="px-5 py-3 font-semibold">
              Low
            </th>
            {hasRain ? (
              <th scope="col" className="px-5 py-3 font-semibold">
                Rainy days
              </th>
            ) : null}
            <th scope="col" className="w-2/5 px-5 py-3">
              <span className="sr-only">Temperature range</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {climate.months.map((m) => (
            <tr key={m.month}>
              <th scope="row" className="px-5 py-2.5 font-semibold">
                {m.month}
              </th>
              <td className="px-5 py-2.5 tabular-nums">{m.highF}°</td>
              <td className="px-5 py-2.5 text-fg-muted tabular-nums">{m.lowF}°</td>
              {hasRain ? (
                <td className="px-5 py-2.5 text-fg-muted tabular-nums">{m.rainyDays ?? '—'}</td>
              ) : null}
              <td className="px-5 py-2.5" aria-hidden>
                <div className="relative h-2 rounded-full bg-bg-muted">
                  <div
                    className="absolute inset-y-0 rounded-full bg-gradient-to-r from-sky-400 to-coral-500"
                    style={{ left: `${pct(m.lowF)}%`, right: `${100 - pct(m.highF)}%` }}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function CityPage({ params }: Props) {
  const r = await resolve(params);
  if (!r) notFound();
  const { city, country, continent } = r;
  const c = content.city(city.slug);
  if (!c) notFound();
  const inbound = routesForCity(city.slug).filter((ro) => ro.to === city.slug);
  const outbound = routesForCity(city.slug).filter((ro) => ro.from === city.slug);

  return (
    <>
      <JsonLd
        data={withContext(
          destinationLd({
            kind: 'City',
            name: city.name,
            url: urls.city(city.slug),
            description: c.summary,
            geo: CITY_GEO[city.slug],
            containedIn: country.name,
          }),
        )}
      />
      <PageHero
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Destinations', href: urls.destinations() },
          { label: continent.name, href: urls.continent(continent.slug) },
          { label: country.name, href: urls.country(country.slug) },
          { label: city.name, href: urls.city(city.slug) },
        ]}
        eyebrow={country.name}
        title={`${city.name} travel guide`}
        summary={c.summary}
        updated={c.updated}
        aside={
          <CityVisual
            image={c.image}
            showCredit
            label={city.name}
            priority
            className="aspect-[4/3] rounded-[var(--radius-card)] shadow-raised"
            sizes="(min-width: 1024px) 448px, 92vw"
          />
        }
      />
      <ContentLayout
        sidebar={
          <SearchWidget initial={{ to: city.airports[0] }} title={`Find flights to ${city.name}`} />
        }
      >
        <section aria-labelledby="overview">
          <SectionTitle id="overview">Why visit {city.name}?</SectionTitle>
          <Markdown text={c.overview} className="mt-4 max-w-[72ch]" />
        </section>

        <section aria-labelledby="best-time">
          <SectionTitle id="best-time">When is the best time to visit {city.name}?</SectionTitle>
          <Markdown text={c.bestTimeToVisit} className="mt-4 max-w-[72ch]" />
          <h3 className="mt-8 text-h3">{city.name} weather by month</h3>
          <div className="mt-4">
            <ClimateTable climate={c.climate} city={city.name} />
          </div>
        </section>

        <section aria-labelledby="attractions">
          <SectionTitle id="attractions">Top things to do in {city.name}</SectionTitle>
          <ol className="mt-6 grid gap-4 md:grid-cols-2">
            {c.attractions.map((a, i) => (
              <li key={a.name}>
                <Card className="flex h-full gap-4 p-5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft font-display text-sm font-bold text-sky-700">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold">{a.name}</h3>
                    <p className="mt-1 text-[0.9375rem] text-fg-muted">{a.description}</p>
                  </div>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="airports">
          <SectionTitle id="airports">Which airport do you fly into for {city.name}?</SectionTitle>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {city.airports.map((iata) => {
              const page = getAirportByIata(iata);
              const name =
                page?.name ??
                AIRPORT_INDEX.find((a) => a.iata === iata)?.name ??
                airportCityName(iata);
              return (
                <li
                  key={iata}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4"
                >
                  <span className="font-mono text-sm font-bold text-primary">{iata}</span>
                  {page ? (
                    <Link
                      href={urls.airport(page.slug)}
                      className="font-semibold text-link hover:underline"
                    >
                      {name}
                    </Link>
                  ) : (
                    <span className="font-semibold">{name}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="getting-around">
          <SectionTitle id="getting-around">How do you get around {city.name}?</SectionTitle>
          <Markdown text={c.gettingAround} className="mt-4 max-w-[72ch]" />
        </section>

        <section aria-labelledby="costs">
          <SectionTitle id="costs">How much does a trip to {city.name} cost?</SectionTitle>
          <dl className="mt-6 divide-y divide-border overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface">
            {c.costs.map((cost) => (
              <div
                key={cost.item}
                className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <dt className="text-fg-muted">{cost.item}</dt>
                <dd className="font-semibold">{cost.cost}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 flex items-center gap-1.5 text-sm text-fg-subtle">
            <Icon name="info" size={15} /> Typical prices, shown as estimates. Exchange rates and
            prices change.
          </p>
        </section>

        {inbound.length ? (
          <section aria-labelledby="flights">
            <SectionTitle id="flights">Flights to {city.name}</SectionTitle>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {inbound.map((ro) => (
                <li key={ro.slug}>
                  <Card interactive className="relative flex h-full flex-col p-5">
                    <p className="text-sm font-semibold text-primary">
                      {ro.fromIata} → {ro.toIata}
                    </p>
                    <Link
                      href={urls.route(ro.slug)}
                      className="mt-1 font-display text-lg font-bold after:absolute after:inset-0 hover:text-primary"
                    >
                      {routeLabel(ro)}
                    </Link>
                    <Suspense fallback={null}>
                      <FromPrice route={ro.slug} className="mt-3 block" />
                    </Suspense>
                  </Card>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <TipList id="tips" title={`${city.name} travel tips`} tips={c.tips} />
        <FaqList faqs={c.faqs} />
        <RelatedLinks
          id="more"
          title="Keep exploring"
          links={[
            ...outbound.map((ro) => ({
              label: routeLabel(ro),
              href: urls.route(ro.slug),
              meta: 'Flights from here',
            })),
            {
              label: country.name,
              href: urls.country(country.slug),
              icon: 'globe' as const,
              meta: 'Country guide',
            },
            {
              label: continent.name,
              href: urls.continent(continent.slug),
              icon: 'globe' as const,
              meta: 'Continent guide',
            },
          ]}
        />
      </ContentLayout>
    </>
  );
}
