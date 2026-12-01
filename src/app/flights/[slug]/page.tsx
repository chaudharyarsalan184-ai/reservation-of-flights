import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { airlineName } from '@content/airline-index';
import {
  ContentLayout,
  ContentSections,
  EntryNote,
  FaqList,
  PageHero,
  RelatedLinks,
  SectionTitle,
  TipList,
} from '@/components/content/blocks';
import { FromPrice, RouteFares, RouteFaresSkeleton } from '@/components/fares/route-fares';
import { QuickSearchForm } from '@/components/search/quick-search-form';
import { ButtonLink } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Card, FactList, type Fact } from '@/components/ui/primitives';
import {
  airportCityName,
  getAirportByIata,
  getCountry,
  inSentence,
  routeLabel,
  urls,
} from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { formatDuration } from '@/lib/format';
import { airportDistance, describeTimeDifference, timeDifference } from '@/lib/geo';
import {
  airlineByIata,
  allFlightsSlugs,
  relatedRoutes,
  resolveFlightsSlug,
  type FlightsPage,
} from '@/lib/routes-data';
import { pageMetadata } from '@/lib/seo/metadata';
import { buildSearchUrl } from '@/lib/search/params';
import { JsonLd } from '@/components/seo/json-ld';
import { routeTripLd, withContext } from '@/lib/seo/schema';
import type { City } from '@content/catalog';

export function generateStaticParams() {
  return allFlightsSlugs().map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

const MONTH_NAMES: Record<string, string> = {
  Jan: 'January',
  Feb: 'February',
  Mar: 'March',
  Apr: 'April',
  May: 'May',
  Jun: 'June',
  Jul: 'July',
  Aug: 'August',
  Sep: 'September',
  Oct: 'October',
  Nov: 'November',
  Dec: 'December',
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = resolveFlightsSlug(slug);
  if (!page) return {};
  const path = urls.route(slug);
  if (page.kind === 'route') {
    const c = content.route(slug);
    return pageMetadata({
      title: `${page.from.name} to ${page.to.name} Flights (${page.route.fromIata}–${page.route.toIata})`,
      description: c
        ? `${c.summary.split('. ')[0]}. Compare fares and book with a real travel agent.`
        : `Compare flights from ${page.from.name} to ${page.to.name} and book with a real travel agent.`,
      path,
    });
  }
  const verb = page.kind === 'from' ? 'from' : 'to';
  return pageMetadata({
    title: `Cheap Flights ${verb} ${page.city.name}`,
    description: `Compare flights ${verb} ${page.city.name}: popular routes, flight times and airlines. Search live fares and book with support from real travel agents.`,
    path,
  });
}

export default async function FlightsSlugPage({ params }: Props) {
  const { slug } = await params;
  const page = resolveFlightsSlug(slug);
  if (!page) notFound();
  return page.kind === 'route' ? <RoutePage page={page} /> : <CityFlightsPage page={page} />;
}

/* ------------------------------------------------------------- Route page */

function RoutePage({ page }: { page: Extract<FlightsPage, { kind: 'route' }> }) {
  const { route, from, to } = page;
  const c = content.route(route.slug);
  if (!c) notFound();

  const fromAirport = getAirportByIata(route.fromIata);
  const toAirport = getAirportByIata(route.toIata);
  const distance = airportDistance(route.fromIata, route.toIata);
  const tz = timeDifference(route.fromIata, route.toIata);
  const airportLabel = (iata: string, a: ReturnType<typeof getAirportByIata>) =>
    a ? `${a.name} (${iata})` : `${airportCityName(iata)} (${iata})`;

  const facts: Fact[] = [
    distance && {
      label: 'Distance',
      value: `${distance.miles.toLocaleString('en-US')} miles (${distance.km.toLocaleString('en-US')} km) straight-line`,
      icon: 'globe' as const,
    },
    {
      label: 'Nonstop flight time',
      value:
        c.nonstop.available && c.nonstop.typicalMinutes
          ? `About ${formatDuration(c.nonstop.typicalMinutes.outbound)} there, ${formatDuration(c.nonstop.typicalMinutes.return)} back`
          : 'No nonstop flights; one stop or more',
      icon: 'clock' as const,
    },
    {
      label: c.nonstop.available ? 'Nonstop airlines' : 'Common connections',
      value: c.nonstop.available
        ? c.nonstop.airlines.map(airlineName).join(', ')
        : c.connectingVia.map((i) => `${airportCityName(i)} (${i})`).join(', ') ||
          'Varies by airline',
      icon: 'plane' as const,
    },
    tz && {
      label: `Time in ${to.name} vs ${from.name}`,
      value: describeTimeDifference(tz),
      icon: 'globe' as const,
    },
    {
      label: 'Departure airport',
      value: airportLabel(route.fromIata, fromAirport),
      icon: 'takeoff' as const,
    },
    {
      label: 'Arrival airport',
      value: airportLabel(route.toIata, toAirport),
      icon: 'landing' as const,
    },
    {
      label: 'Usually cheapest',
      value: c.cheapestMonths.map((m) => MONTH_NAMES[m]).join(', '),
      estimate: true,
      icon: 'calendar' as const,
    },
    { label: 'Best time to book', value: c.bestTimeToBook, icon: 'tag' as const },
  ].filter(Boolean) as Fact[];

  const airlines = c.nonstop.airlines.map((code) => ({ code, page: airlineByIata(code) }));
  const toCountry = getCountry(to.country);

  return (
    <>
      <JsonLd
        data={withContext(
          routeTripLd({
            name: `Flights from ${from.name} to ${to.name}`,
            url: urls.route(route.slug),
            description: c.summary,
            from: {
              name: fromAirport?.name ?? airportCityName(route.fromIata),
              iata: route.fromIata,
            },
            to: { name: toAirport?.name ?? airportCityName(route.toIata), iata: route.toIata },
          }),
        )}
      />
      <PageHero
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Flights', href: urls.flights() },
          { label: `${from.name} to ${to.name}`, href: urls.route(route.slug) },
        ]}
        eyebrow={`${route.fromIata} → ${route.toIata}`}
        title={`Flights from ${from.name} to ${to.name}`}
        summary={c.summary}
        updated={c.updated}
        aside={
          <QuickSearchForm
            from={route.fromIata}
            to={route.toIata}
            title={`Search ${from.name} to ${to.name}`}
          />
        }
      />
      <ContentLayout
        sidebar={
          <>
            <Card className="p-6">
              <p className="font-display text-lg font-bold">Book with a real agent</p>
              <p className="mt-2 text-[0.9375rem] text-fg-muted">
                Pick a flight online and a travel agent calls you to confirm the fare and seats. No
                card details are taken on this website.
              </p>
              <ButtonLink
                href={buildSearchUrl({ from: route.fromIata, to: route.toIata })}
                variant="cta"
                className="mt-4 w-full"
              >
                <Icon name="search" /> Search {route.fromIata} to {route.toIata}
              </ButtonLink>
            </Card>
            <Card className="p-6">
              <p className="font-semibold">Explore {to.name}</p>
              <ul className="mt-3 flex flex-col gap-1 text-[0.9375rem]">
                <li>
                  <a
                    className="inline-flex min-h-10 items-center text-link hover:underline"
                    href={urls.city(to.slug)}
                  >
                    {to.name} travel guide
                  </a>
                </li>
                {toAirport ? (
                  <li>
                    <a
                      className="inline-flex min-h-10 items-center text-link hover:underline"
                      href={urls.airport(toAirport.slug)}
                    >
                      {toAirport.name} guide
                    </a>
                  </li>
                ) : null}
                <li>
                  <a
                    className="inline-flex min-h-10 items-center text-link hover:underline"
                    href={urls.toCity(to.slug)}
                  >
                    All flights to {to.name}
                  </a>
                </li>
                {toCountry ? (
                  <li>
                    <a
                      className="inline-flex min-h-10 items-center text-link hover:underline"
                      href={urls.country(toCountry.slug)}
                    >
                      {toCountry.name}
                    </a>
                  </li>
                ) : null}
              </ul>
            </Card>
          </>
        }
      >
        <section aria-labelledby="key-facts">
          <SectionTitle id="key-facts">
            {from.name} to {to.name} flight facts
          </SectionTitle>
          <FactList facts={facts} className="mt-6" />
          <p className="mt-3 text-sm text-fg-subtle">
            Distance and time difference are calculated from airport coordinates and official time
            zones. Flight times are typical scheduled times; check your booking for exact times.
          </p>
        </section>

        <section aria-labelledby="fares">
          <SectionTitle id="fares">
            How much do flights from {from.name} to {to.name} cost?
          </SectionTitle>
          <div className="mt-6">
            <Suspense fallback={<RouteFaresSkeleton />}>
              <RouteFares route={route} fromName={from.name} toName={to.name} />
            </Suspense>
          </div>
        </section>

        <ContentSections sections={c.sections} idPrefix="route" />

        {airlines.length ? (
          <section aria-labelledby="airlines">
            <SectionTitle id="airlines">
              Airlines flying nonstop from {from.name} to {to.name}
            </SectionTitle>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {airlines.map(({ code, page: a }) => (
                <li
                  key={code}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-soft font-display text-sm font-bold text-sky-700">
                    {code}
                  </span>
                  {a ? (
                    <a
                      href={urls.airline(a.slug)}
                      className="font-semibold text-link hover:underline"
                    >
                      {a.name}
                    </a>
                  ) : (
                    <span className="font-semibold">{airlineName(code)}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <AirportPair fromIata={route.fromIata} toIata={route.toIata} from={from} to={to} />

        {c.entry ? (
          <section aria-labelledby="entry">
            <SectionTitle id="entry">
              Do you need a visa to travel to {toCountry ? inSentence(toCountry.name) : to.name}?
            </SectionTitle>
            <div className="mt-6">
              <EntryNote
                title="Check entry requirements before you book"
                summary={c.entry.summary}
                sources={c.entry.sources}
              />
            </div>
          </section>
        ) : null}

        <TipList
          id="tips"
          title={`Tips for flying from ${from.name} to ${to.name}`}
          tips={c.tips}
        />
        <FaqList faqs={c.faqs} />
        <RelatedLinks
          id="related"
          title="Related routes"
          links={relatedRoutes(route).map((r) => ({
            label: routeLabel(r),
            href: urls.route(r.slug),
            meta: `${r.fromIata} → ${r.toIata}`,
          }))}
        />
      </ContentLayout>
    </>
  );
}

function AirportPair({
  fromIata,
  toIata,
  from,
  to,
}: {
  fromIata: string;
  toIata: string;
  from: City;
  to: City;
}) {
  const ends = [
    { iata: fromIata, city: from, role: 'Departure' },
    { iata: toIata, city: to, role: 'Arrival' },
  ];
  return (
    <section aria-labelledby="airports">
      <SectionTitle id="airports">Airports on this route</SectionTitle>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {ends.map(({ iata, city, role }) => {
          const a = getAirportByIata(iata);
          const ac = a ? content.airport(iata) : null;
          return (
            <Card key={iata} className="flex flex-col p-6">
              <p className="text-sm font-semibold text-primary">
                {role} · {city.name}
              </p>
              <p className="mt-1 font-display text-lg font-bold">
                {a?.name ?? `${airportCityName(iata)} (${iata})`}
              </p>
              <p className="mt-2 flex-1 text-[0.9375rem] text-fg-muted">
                {ac
                  ? ac.summary.split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.')
                  : `${city.name}'s airports: ${city.airports.join(', ')}.`}
              </p>
              {a ? (
                <a
                  href={urls.airport(a.slug)}
                  className="mt-4 inline-flex min-h-11 items-center gap-1 font-semibold text-link hover:underline"
                >
                  {iata} airport guide <Icon name="arrow-right" size={16} />
                </a>
              ) : null}
            </Card>
          );
        })}
      </div>
    </section>
  );
}

/* --------------------------------------------- Flights from / to a city */

function CityFlightsPage({ page }: { page: Extract<FlightsPage, { kind: 'from' | 'to' }> }) {
  const { city, routes } = page;
  const isFrom = page.kind === 'from';
  const country = getCountry(city.country);
  const cityContent = content.city(city.slug);
  const summary = isFrom
    ? `Find cheap flights from ${city.name} to ${routes.length} popular destination${routes.length > 1 ? 's' : ''}, including ${routes
        .slice(0, 3)
        .map((r) => routeLabel(r).split(' to ')[1])
        .join(
          ', ',
        )}. Flights depart from ${city.airports.join(', ')}. Compare flight times, nonstop airlines and current fares, then book with help from a real travel agent who confirms every detail by phone.`
    : `Find cheap flights to ${city.name} from ${routes.length} US cit${routes.length > 1 ? 'ies' : 'y'}, including ${routes
        .slice(0, 3)
        .map((r) => routeLabel(r).split(' to ')[0])
        .join(
          ', ',
        )}. ${city.name} is served by ${city.airports.join(', ')}. Compare flight times, nonstop airlines and current fares, then book with help from a real travel agent who confirms every detail.`;

  return (
    <>
      <PageHero
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Flights', href: urls.flights() },
          {
            label: `Flights ${isFrom ? 'from' : 'to'} ${city.name}`,
            href: isFrom ? urls.fromCity(city.slug) : urls.toCity(city.slug),
          },
        ]}
        eyebrow={city.airports.join(' · ')}
        title={`Cheap flights ${isFrom ? 'from' : 'to'} ${city.name}`}
        summary={summary}
        aside={
          <QuickSearchForm
            from={isFrom ? city.airports[0] : undefined}
            to={isFrom ? undefined : city.airports[0]}
          />
        }
      />
      <ContentLayout>
        <section aria-labelledby="routes">
          <SectionTitle id="routes">
            Popular routes {isFrom ? 'from' : 'to'} {city.name}
          </SectionTitle>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {routes.map((r) => {
              const rc = content.route(r.slug);
              return (
                <li key={r.slug}>
                  <Card interactive className="relative flex h-full flex-col p-5">
                    <p className="text-sm font-semibold text-primary">
                      {r.fromIata} → {r.toIata}
                    </p>
                    <a
                      href={urls.route(r.slug)}
                      className="mt-1 font-display text-lg font-bold after:absolute after:inset-0 hover:text-primary"
                    >
                      {routeLabel(r)}
                    </a>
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
        {cityContent ? (
          <section aria-labelledby="about-city">
            <SectionTitle id="about-city">About {city.name}</SectionTitle>
            <p className="mt-4 max-w-[72ch] leading-relaxed">{cityContent.summary}</p>
            <a
              href={urls.city(city.slug)}
              className="mt-4 inline-flex min-h-11 items-center gap-1 font-semibold text-link hover:underline"
            >
              Read our {city.name} travel guide <Icon name="arrow-right" size={16} />
            </a>
          </section>
        ) : null}
        <RelatedLinks
          id="more"
          title="Explore more"
          links={[
            ...(country
              ? [
                  {
                    label: country.name,
                    href: urls.country(country.slug),
                    icon: 'globe' as const,
                    meta: 'Country guide',
                  },
                ]
              : []),
            { label: 'All flight routes', href: urls.flights(), icon: 'plane' as const },
            { label: 'Flight deals', href: urls.deals(), icon: 'tag' as const },
          ]}
        />
      </ContentLayout>
    </>
  );
}
