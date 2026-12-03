import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { airlineName } from '@content/airline-index';
import { ContentLayout, PageHero, RelatedLinks, SectionTitle } from '@/components/content/blocks';
import { CityVisual } from '@/components/content/city-visual';
import { DealGrid, DealGridSkeleton, DealSidebar, RouteLine } from '@/components/fares/deal-cards';
import { buttonClasses } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Card, Skeleton } from '@/components/ui/primitives';
import { DEAL_CATEGORIES, ROUTES, cityName, urls } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { resolveDeal } from '@/lib/fares/deals.server';
import { SAMPLE_LABELS } from '@/lib/fares/sample-dates';
import { formatCheckedDate, formatLocalDate, formatPrice } from '@/lib/format';
import { buildSearchUrl } from '@/lib/search/params';
import { pageMetadata } from '@/lib/seo/metadata';
import { JsonLd } from '@/components/seo/json-ld';
import { offerLd, withContext } from '@/lib/seo/schema';

export const generateStaticParams = () =>
  content
    .deals()
    .filter((d) => d.status === 'active')
    .map((d) => ({ category: d.category, deal: d.slug }));

type Props = { params: Promise<{ category: string; deal: string }> };

async function find(params: Props['params']) {
  const { category, deal } = await params;
  const d = content.deal(deal);
  return d && d.category === category ? d : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await find(params);
  if (!d) return {};
  return pageMetadata({
    title: d.title,
    description: d.blurb,
    path: urls.deal(d.category, d.slug),
  });
}

async function DealPrice({ slug }: { slug: string }) {
  await connection();
  const deal = content.deal(slug)!;
  const live = resolveDeal(deal);
  const route = ROUTES.find((r) => r.slug === deal.route)!;
  if (!live) {
    return (
      <Card className="p-6">
        <p className="font-display text-lg font-bold">See today&apos;s fares for this route</p>
        <Link
          href={buildSearchUrl({ from: route.fromIata, to: route.toIata })}
          className={buttonClasses('cta', 'md', 'mt-4')}
        >
          <Icon name="search" /> Search live fares
        </Link>
      </Card>
    );
  }
  const fare = live.fare;
  return (
    <>
      {fare ? (
        <JsonLd
          data={withContext(
            offerLd({
              name: deal.title,
              url: urls.deal(deal.category, deal.slug),
              searchUrl: live.searchUrl,
              price: fare.price,
              currency: fare.currency,
              validFrom: fare.checkedAt,
              validThrough: fare.validThrough,
              from: { name: live.fromName, iata: live.fromIata },
              to: { name: live.toName, iata: live.toIata },
              depart: live.depart,
              ret: live.return,
            }),
          )}
        />
      ) : null}
      <Card className="overflow-hidden">
        <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="relative isolate min-h-52 overflow-hidden bg-navy-800 md:min-h-full">
            <CityVisual
              image={live.image}
              label={live.toName}
              sizes="(min-width: 768px) 40vw, 100vw"
              priority
              className="absolute inset-0 -z-10"
            />
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950/85 via-navy-950/10 to-navy-950/20"
            />
            <div className="flex h-full flex-col justify-end p-6 text-white">
              <p className="text-xs font-bold tracking-[0.14em] text-white/80 uppercase">
                Round trip · Economy
              </p>
              <p className="mt-1 font-display text-2xl leading-tight font-extrabold">
                {live.fromName} to {live.toName}
              </p>
            </div>
          </div>
          <div className="flex flex-col p-6 sm:p-8">
            <RouteLine
              size="lg"
              fromIata={live.fromIata}
              toIata={live.toIata}
              fromName={live.fromName}
              toName={live.toName}
            />
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 text-[0.9375rem]">
              {[
                { label: 'Depart', value: formatLocalDate(live.depart), icon: 'takeoff' as const },
                { label: 'Return', value: formatLocalDate(live.return), icon: 'landing' as const },
                {
                  label: 'Airline',
                  value: fare
                    ? `${airlineName(fare.carrier)} · ${fare.stops === 0 ? 'nonstop' : `${fare.stops} stop${fare.stops > 1 ? 's' : ''}`}`
                    : 'Shown in live results',
                  icon: 'plane' as const,
                },
                { label: 'Passengers', value: '1 adult', icon: 'users' as const },
              ].map((x) => (
                <div key={x.label} className="flex min-w-0 gap-2.5">
                  <Icon name={x.icon} size={18} className="mt-0.5 shrink-0 text-link" />
                  <div className="min-w-0">
                    <dt className="text-xs font-medium text-fg-subtle">{x.label}</dt>
                    <dd className="font-semibold text-fg">{x.value}</dd>
                  </div>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex flex-1 flex-wrap items-end justify-between gap-4 border-t border-dashed border-border-strong pt-6">
              {fare ? (
                <div>
                  <p className="text-sm text-fg-muted">Lowest fare we found, per adult</p>
                  <p className="font-display text-[clamp(2.25rem,1.8rem+1.6vw,3rem)] leading-none font-extrabold tabular-nums">
                    {formatPrice(fare.price, fare.currency)}
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-fg-muted">Round trip, per adult</p>
                  <p className="font-display text-2xl leading-tight font-extrabold">
                    See today&apos;s fare
                  </p>
                </div>
              )}
              <Link href={live.searchUrl} className={buttonClasses('cta', 'lg', 'max-sm:w-full')}>
                View deal <Icon name="arrow-right" size={18} />
              </Link>
            </div>
            <p className="mt-4 text-sm text-fg-subtle">
              {fare ? (
                <>
                  Checked <time dateTime={fare.checkedAt}>{formatCheckedDate(fare.checkedAt)}</time>
                  .{' '}
                </>
              ) : null}
              Prices change constantly; the live search shows what is bookable now.
            </p>
          </div>
        </div>
      </Card>
    </>
  );
}

export default async function DealPage({ params }: Props) {
  const d = await find(params);
  if (!d || d.status !== 'active') notFound();
  const cat = DEAL_CATEGORIES.find((c) => c.slug === d.category)!;
  const route = ROUTES.find((r) => r.slug === d.route)!;

  return (
    <>
      <PageHero
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Deals', href: urls.deals() },
          { label: cat.name, href: urls.dealCategory(cat.slug) },
          { label: d.title, href: urls.deal(d.category, d.slug) },
        ]}
        eyebrow={`${cat.name} · ${SAMPLE_LABELS[d.sample]}`}
        title={d.title}
        summary={`${d.blurb} The fare shown is the lowest round-trip economy price for one adult on the dates listed, checked against live prices.`}
      />
      <ContentLayout sidebar={<DealSidebar current={cat.slug} />}>
        <section aria-labelledby="fare">
          <SectionTitle id="fare">Today&apos;s fare</SectionTitle>
          <div className="mt-6">
            <Suspense
              fallback={
                <Card className="p-6">
                  <Skeleton className="h-72 w-full" />
                </Card>
              }
            >
              <DealPrice slug={d.slug} />
            </Suspense>
          </div>
        </section>
        <section aria-labelledby="more">
          <SectionTitle id="more">
            More {cat.name.toLowerCase().replace(/(flight|vacation)s$/, '$1')} deals
          </SectionTitle>
          <div className="mt-6">
            <Suspense fallback={<DealGridSkeleton count={3} />}>
              <DealGrid category={cat.slug} exclude={d.slug} limit={4} />
            </Suspense>
          </div>
        </section>
        <RelatedLinks
          id="route"
          title="Plan your trip"
          links={[
            {
              label: `${cityName(route.from)} to ${cityName(route.to)} flight guide`,
              href: urls.route(route.slug),
              meta: 'Flight times, airlines, tips',
            },
            {
              label: `${cityName(route.to)} travel guide`,
              href: urls.city(route.to),
              icon: 'map-pin' as const,
            },
            {
              label: `All ${cat.name.toLowerCase()} deals`,
              href: urls.dealCategory(cat.slug),
              icon: 'tag' as const,
            },
          ]}
        />
      </ContentLayout>
    </>
  );
}
