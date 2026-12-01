import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AIRPORT_GEO } from '@content/airport-geo';
import { airlineName } from '@content/airline-index';
import {
  ContentLayout,
  FaqList,
  PageHero,
  RelatedLinks,
  SectionTitle,
  SourceList,
  TipList,
} from '@/components/content/blocks';
import { Markdown } from '@/components/content/markdown';
import { SearchWidget } from '@/components/search/search-widget';
import { Icon } from '@/components/ui/icon';
import { Card, FactList, type Fact } from '@/components/ui/primitives';
import { AIRPORTS, airportCityName, getCity, routeLabel, urls } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { routesForAirport, airlineByIata } from '@/lib/routes-data';
import { JsonLd } from '@/components/seo/json-ld';
import { airportLd, withContext } from '@/lib/seo/schema';
import { pageMetadata } from '@/lib/seo/metadata';
import { resolveImage } from '@/lib/images.server';

export function generateStaticParams() {
  return AIRPORTS.map((a) => ({ slug: a.slug }));
}

type Props = { params: Promise<{ slug: string }> };

const bySlug = (slug: string) => AIRPORTS.find((a) => a.slug === slug) ?? null;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = bySlug((await params).slug);
  if (!a) return {};
  const c = content.airport(a.iata);
  return pageMetadata({
    title: `${a.name} (${a.iata}): Terminals & Transport`,
    description: c
      ? `${a.name} (${a.iata}) guide: terminals, airlines, getting to ${airportCityName(a.iata)}, lounges and tips. Updated ${c.updated}.`
      : `${a.name} (${a.iata}) airport guide.`,
    path: urls.airport(a.slug),
  });
}

function MapEmbed({ iata, name }: { iata: string; name: string }) {
  const g = AIRPORT_GEO[iata];
  if (!g) return null;
  const d = 0.06;
  const bbox = [g.lon - d, g.lat - d * 0.6, g.lon + d, g.lat + d * 0.6].join(',');
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${g.lat},${g.lon}`;
  return (
    <figure className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-bg-muted">
      <iframe
        title={`Map of ${name}`}
        src={src}
        loading="lazy"
        className="aspect-[16/9] w-full"
        referrerPolicy="no-referrer"
      />
      <figcaption className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-fg-muted">
        <span>
          {g.lat.toFixed(4)}, {g.lon.toFixed(4)} · Map © OpenStreetMap contributors
        </span>
        <a
          href={`https://www.openstreetmap.org/?mlat=${g.lat}&mlon=${g.lon}#map=13/${g.lat}/${g.lon}`}
          rel="noopener"
          className="inline-flex min-h-11 items-center gap-1 font-semibold text-link hover:underline"
        >
          Open larger map <Icon name="external-link" size={14} />
        </a>
      </figcaption>
    </figure>
  );
}

export default async function AirportPage({ params }: Props) {
  const a = bySlug((await params).slug);
  if (!a) notFound();
  const c = content.airport(a.iata);
  if (!c) notFound();

  const geo = AIRPORT_GEO[a.iata];
  const photo = resolveImage(c.image);
  const city = getCity(a.city);
  const cityLabel = airportCityName(a.iata);
  const routes = routesForAirport(a.iata);

  const facts: Fact[] = [
    { label: 'IATA / ICAO code', value: `${a.iata} / ${geo?.icao ?? '—'}`, icon: 'tag' },
    { label: 'City', value: cityLabel, icon: 'map-pin' },
    { label: 'Address', value: c.address, icon: 'building' },
    { label: 'Terminals', value: c.terminals.map((t) => t.name).join('; '), icon: 'plane' },
    ...(geo
      ? [{ label: 'Time zone', value: geo.tz.replace(/_/g, ' '), icon: 'clock' as const }]
      : []),
    {
      label: 'Official website',
      value: (
        <a href={c.website} rel="noopener" className="text-link hover:underline">
          {new URL(c.website).hostname.replace(/^www\./, '')}
        </a>
      ),
      icon: 'globe',
    },
  ];

  return (
    <>
      <JsonLd
        data={withContext(
          airportLd({
            name: a.name,
            iata: a.iata,
            icao: geo?.icao,
            url: urls.airport(a.slug),
            description: c.summary,
            address: c.address,
            website: c.website,
            geo: geo ? { lat: geo.lat, lon: geo.lon } : undefined,
          }),
        )}
      />
      <PageHero
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Airports', href: urls.airports() },
          { label: `${a.name} (${a.iata})`, href: urls.airport(a.slug) },
        ]}
        eyebrow={`${cityLabel} · ${a.iata}`}
        title={`${a.name} (${a.iata})`}
        summary={c.summary}
        updated={c.updated}
        aside={<SearchWidget initial={{ from: a.iata }} title={`Search flights from ${a.iata}`} />}
      />
      <ContentLayout
        sidebar={
          <Card className="p-6">
            <p className="font-display text-lg font-bold">{a.iata} at a glance</p>
            <ul className="mt-3 flex flex-col gap-2 text-[0.9375rem]">
              <li>
                <span className="text-fg-muted">Terminals:</span> {c.terminals.length}
              </li>
              <li>
                <span className="text-fg-muted">Airlines listed:</span> {c.airlines.length}
              </li>
              {city ? (
                <li>
                  <Link
                    href={urls.city(city.slug)}
                    className="inline-flex min-h-10 items-center text-link hover:underline"
                  >
                    {city.name} travel guide
                  </Link>
                </li>
              ) : null}
            </ul>
            <div className="mt-4 border-t border-border pt-4">
              <SourceList sources={c.sources} />
            </div>
          </Card>
        }
      >
        <section aria-labelledby="facts">
          <SectionTitle id="facts">{a.iata} airport key facts</SectionTitle>
          <FactList facts={facts} className="mt-6" />
        </section>

        <section aria-labelledby="overview">
          <SectionTitle id="overview">About {a.name}</SectionTitle>
          <Markdown text={c.overview} className="mt-4 max-w-[72ch]" />
          {photo ? (
            <figure className="mt-6 overflow-hidden rounded-[var(--radius-card)]">
              <Image
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                sizes="(min-width: 1280px) 900px, (min-width: 1024px) 60vw, 92vw"
                placeholder="blur"
                blurDataURL={photo.blurDataURL}
                className="h-auto w-full"
              />
              {photo.credit ? (
                <figcaption className="px-1 pt-2 text-xs text-fg-subtle">{photo.credit}</figcaption>
              ) : null}
            </figure>
          ) : null}
          <div className="mt-6">
            <MapEmbed iata={a.iata} name={a.name} />
          </div>
        </section>

        <section aria-labelledby="terminals">
          <SectionTitle id="terminals">
            Which terminal does my airline use at {a.iata}?
          </SectionTitle>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {c.terminals.map((t) => (
              <Card key={t.name} className="p-5">
                <p className="font-display text-lg font-bold">{t.name}</p>
                {t.airlines.length ? (
                  <p className="mt-1 text-sm font-medium text-primary">{t.airlines.join(' · ')}</p>
                ) : null}
                {t.notes ? (
                  <Markdown text={t.notes} className="mt-2 text-[0.9375rem] text-fg-muted" />
                ) : null}
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="airlines">
          <SectionTitle id="airlines">Which airlines fly from {a.iata}?</SectionTitle>
          <ul className="mt-6 flex flex-wrap gap-2">
            {c.airlines.map((code) => {
              const page = airlineByIata(code);
              const label = `${airlineName(code)} (${code})`;
              return (
                <li key={code}>
                  {page ? (
                    <Link
                      href={urls.airline(page.slug)}
                      className="inline-flex min-h-11 items-center rounded-full border border-border bg-surface px-4 text-sm font-semibold text-link hover:border-primary"
                    >
                      {label}
                    </Link>
                  ) : (
                    <span className="inline-flex min-h-11 items-center rounded-full border border-border bg-surface px-4 text-sm font-medium">
                      {label}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <h3 className="mt-8 text-h3">Popular destinations from {a.iata}</h3>
          <p className="mt-3 max-w-[72ch] text-fg-muted">{c.topDestinations.join(' · ')}</p>
        </section>

        <section aria-labelledby="transport">
          <SectionTitle id="transport">
            How do you get from {a.iata} to {cityLabel}?
          </SectionTitle>
          <div className="mt-6 grid gap-4">
            {c.transport.map((t) => (
              <Card key={t.mode} className="p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="font-display text-lg font-bold">{t.mode}</p>
                  <p className="text-sm text-fg-muted">
                    {[t.time, t.cost].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <Markdown text={t.details} className="mt-2 max-w-[72ch] text-[0.9375rem]" />
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="facilities">
          <SectionTitle id="facilities">Facilities and lounges at {a.iata}</SectionTitle>
          <ul className="mt-6 grid gap-2 sm:grid-cols-2">
            {c.facilities.map((f) => (
              <li key={f} className="flex gap-2.5 text-[0.9375rem]">
                <Icon name="check" size={18} className="mt-0.5 shrink-0 text-success-600" />
                {f}
              </li>
            ))}
          </ul>
          {c.lounges.length ? (
            <div className="relative mt-8 overflow-x-auto rounded-[var(--radius-card)] border border-border">
              <table className="w-full min-w-[32rem] text-left text-[0.9375rem]">
                <caption className="sr-only">Airport lounges</caption>
                <thead className="bg-bg-subtle text-sm text-fg-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Lounge
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Location
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Who can use it
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {c.lounges.map((l) => (
                    <tr key={l.name + l.location}>
                      <th scope="row" className="px-4 py-3 font-semibold">
                        {l.name}
                      </th>
                      <td className="px-4 py-3 text-fg-muted">{l.location}</td>
                      <td className="px-4 py-3 text-fg-muted">{l.access}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>

        <TipList id="tips" title={`Tips for flying from ${a.iata}`} tips={c.tips} />
        <FaqList faqs={c.faqs} />
        <RelatedLinks
          id="routes"
          title={`Flights from and to ${a.iata}`}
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
