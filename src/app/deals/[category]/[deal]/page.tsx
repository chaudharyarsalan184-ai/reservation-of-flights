import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { airlineName } from '@content/airline-index';
import { ContentLayout, PageHero, RelatedLinks, SectionTitle } from '@/components/content/blocks';
import { DealGrid, DealGridSkeleton } from '@/components/fares/deal-cards';
import { buttonClasses } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Card, FactList, Skeleton } from '@/components/ui/primitives';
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
        <p className="font-display text-lg font-bold">We&apos;re re-checking this fare</p>
        <p className="mt-1 text-fg-muted">
          We only show prices checked in the last day and a half. See today&apos;s live fares for
          this route instead.
        </p>
        <Link
          href={buildSearchUrl({ from: route.fromIata, to: route.toIata })}
          className={buttonClasses('cta', 'md', 'mt-4')}
        >
          <Icon name="search" /> Search live fares
        </Link>
      </Card>
    );
  }
  return (
    <>
      <JsonLd
        data={withContext(
          offerLd({
            name: deal.title,
            url: urls.deal(deal.category, deal.slug),
            searchUrl: live.searchUrl,
            price: live.price,
            currency: live.currency,
            validFrom: live.checkedAt,
            validThrough: live.validThrough,
            from: { name: live.fromName, iata: live.fromIata },
            to: { name: live.toName, iata: live.toIata },
            depart: live.depart,
            ret: live.return,
          }),
        )}
      />
      <Card className="overflow-hidden">
        <div className="bg-band p-6 text-band-fg">
          <p className="text-sm text-navy-200">Lowest fare we found, per adult, round trip</p>
          <p className="mt-1 font-display text-[clamp(2rem,1.6rem+1.5vw,2.75rem)] font-extrabold text-white tabular-nums">
            {formatPrice(live.price, live.currency)}
          </p>
          <p className="mt-1 text-sm text-navy-100">
            Checked <time dateTime={live.checkedAt}>{formatCheckedDate(live.checkedAt)}</time>.
            Prices change constantly; the live search shows today&apos;s fare.
          </p>
        </div>
        <div className="p-6">
          <FactList
            columns={2}
            facts={[
              {
                label: 'Route',
                value: `${live.fromName} (${live.fromIata}) → ${live.toName} (${live.toIata})`,
                icon: 'plane',
              },
              {
                label: 'Travel dates',
                value: `${formatLocalDate(live.depart)} – ${formatLocalDate(live.return)}`,
                icon: 'calendar',
              },
              {
                label: 'Airline',
                value: `${airlineName(live.carrier)} · ${live.stops === 0 ? 'nonstop' : `${live.stops} stop${live.stops > 1 ? 's' : ''}`}`,
                icon: 'takeoff',
              },
              { label: 'Cabin and passengers', value: 'Economy · 1 adult', icon: 'users' },
            ]}
          />
          <Link href={live.searchUrl} className={buttonClasses('cta', 'lg', 'mt-6 w-full')}>
            <Icon name="search" /> See live fares for these dates
          </Link>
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
      <ContentLayout>
        <section aria-labelledby="fare">
          <SectionTitle id="fare">Today&apos;s fare</SectionTitle>
          <div className="mt-6">
            <Suspense
              fallback={
                <Card className="p-6">
                  <Skeleton className="h-24 w-full" />
                </Card>
              }
            >
              <DealPrice slug={d.slug} />
            </Suspense>
          </div>
        </section>
        <section aria-labelledby="more">
          <SectionTitle id="more">More {cat.name.toLowerCase()} deals</SectionTitle>
          <div className="mt-6">
            <Suspense fallback={<DealGridSkeleton count={3} />}>
              <DealGrid category={cat.slug} limit={4} />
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
