import Link from 'next/link';
import { airlineName } from '@content/airline-index';
import { CityVisual } from '@/components/content/city-visual';
import { buttonClasses } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Card, Skeleton } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import { DEAL_CATEGORIES, urls } from '@/lib/catalog';
import { cachedLiveDeals } from '@/lib/fares/cached.server';
import type { LiveDeal } from '@/lib/fares/deals.server';
import { formatCheckedDate, formatLocalDate, formatPrice } from '@/lib/format';

const stopsLabel = (stops: number) =>
  stops === 0 ? 'Nonstop' : `${stops} stop${stops > 1 ? 's' : ''}`;

/** Airport codes joined by a dashed flight path, with the city names underneath. */
export function RouteLine({
  fromIata,
  toIata,
  fromName,
  toName,
  size = 'md',
}: {
  fromIata: string;
  toIata: string;
  fromName: string;
  toName: string;
  size?: 'md' | 'lg';
}) {
  const code = cn(
    'font-display leading-none font-extrabold tracking-tight text-fg',
    size === 'lg' ? 'text-[clamp(1.75rem,1.4rem+1.4vw,2.5rem)]' : 'text-2xl',
  );
  return (
    <div className="grid grid-cols-[auto_minmax(2rem,1fr)_auto] items-center gap-x-3 gap-y-1">
      <span className={code}>{fromIata}</span>
      <span aria-hidden className="relative flex items-center">
        <span className="h-px w-full border-t-2 border-dashed border-border-strong" />
        <span className="absolute left-1/2 grid size-7 -translate-x-1/2 place-items-center rounded-full bg-primary-soft text-link">
          <Icon name="plane" size={15} />
        </span>
      </span>
      <span className={cn(code, 'text-right')}>{toIata}</span>
      <span className="truncate text-sm text-fg-muted">{fromName}</span>
      <span className="sr-only">to</span>
      <span className="col-start-3 truncate text-right text-sm text-fg-muted">{toName}</span>
    </div>
  );
}

/**
 * Deal card: destination photo, route, travel dates and, when we have a fresh sample, the
 * airline, "from" price and when it was checked. "View deal" opens live search with exactly
 * these dates, route, cabin and passengers. Without a fresh sample the card still shows, with
 * no price.
 */
export function DealCard({ d, showCategory }: { d: LiveDeal; showCategory?: boolean }) {
  const category = DEAL_CATEGORIES.find((c) => c.slug === d.deal.category);
  const f = d.fare;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface shadow-card transition-[box-shadow,transform,border-color] duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-1 hover:border-border-strong hover:shadow-raised motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative isolate aspect-[16/9] overflow-hidden bg-navy-800">
        <CityVisual
          image={d.image}
          label={d.toName}
          sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="absolute inset-0 -z-10 transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950/85 via-navy-950/15 to-navy-950/30"
        />
        <div className="flex h-full flex-col justify-between p-4">
          <div className="flex flex-wrap items-center gap-2">
            {showCategory && category ? (
              <span className="rounded-full bg-cta px-2.5 py-1 text-xs leading-none font-bold text-cta-fg">
                {category.name}
              </span>
            ) : null}
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs leading-none font-bold text-navy-900">
              Round trip · Economy
            </span>
          </div>
          <h3 className="font-display text-xl leading-tight font-extrabold text-white">
            <Link
              href={urls.deal(d.deal.category, d.deal.slug)}
              className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {d.fromName} to {d.toName}
            </Link>
          </h3>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <RouteLine
          fromIata={d.fromIata}
          toIata={d.toIata}
          fromName={d.fromName}
          toName={d.toName}
        />

        <ul className="mt-4 flex flex-col gap-2 text-sm text-fg-muted">
          <li className="flex items-center gap-2">
            <Icon name="calendar" size={16} className="shrink-0 text-fg-subtle" />
            <span>
              {formatLocalDate(d.depart)} – {formatLocalDate(d.return)}
            </span>
          </li>
          <li className="flex items-center gap-2">
            <Icon name="takeoff" size={16} className="shrink-0 text-fg-subtle" />
            <span>{f ? `${airlineName(f.carrier)} · ${stopsLabel(f.stops)}` : '1 adult'}</span>
          </li>
        </ul>

        <div className="mt-5 flex flex-1 items-end justify-between gap-3 border-t border-dashed border-border-strong pt-4">
          {f ? (
            <div className="min-w-0">
              <p className="text-xs font-medium text-fg-subtle">From, per adult</p>
              <p className="font-display text-[1.75rem] leading-tight font-extrabold tabular-nums">
                {formatPrice(f.price, f.currency)}
              </p>
            </div>
          ) : (
            <div className="min-w-0">
              <p className="text-xs font-medium text-fg-subtle">Live price</p>
              <p className="font-display text-lg leading-tight font-extrabold">
                See today&apos;s fare
              </p>
            </div>
          )}
          <Link href={d.searchUrl} className={buttonClasses('cta', 'sm', 'shrink-0')}>
            View deal <Icon name="arrow-right" size={16} />
          </Link>
        </div>
        <p className="mt-3 text-xs text-fg-subtle">
          {f ? (
            <>
              Price checked <time dateTime={f.checkedAt}>{formatCheckedDate(f.checkedAt)}</time>
            </>
          ) : (
            'Live prices load when you open the deal'
          )}
        </p>
      </div>
    </article>
  );
}

/*
 * Cards keep a comfortable width whatever the column they sit in: at least 17.5rem, and they
 * share the row equally. Empty tracks are kept, so a single deal does not stretch across the page.
 */
const GRID = 'grid gap-5 lg:gap-6 grid-cols-[repeat(auto-fill,minmax(min(100%,17.5rem),1fr))]';

/** Live deal grid (cached, refreshed every 15 minutes; see cached.server.ts). Renders `empty` only when the category has no active deals. */
export async function DealGrid({
  category,
  exclude,
  limit,
  showCategory,
  empty,
}: {
  category?: string;
  /** Deal slug to leave out (the deal the page is about). */
  exclude?: string;
  limit?: number;
  showCategory?: boolean;
  empty?: React.ReactNode;
}) {
  const deals = (await cachedLiveDeals(category))
    .filter((d) => d.deal.slug !== exclude)
    .slice(0, limit);
  if (!deals.length) return <>{empty ?? null}</>;
  return (
    <ul className={GRID}>
      {deals.map((d) => (
        <li key={d.deal.slug}>
          <DealCard d={d} showCategory={showCategory} />
        </li>
      ))}
    </ul>
  );
}

export function DealGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <ul className={GRID} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <Card className="flex flex-col overflow-hidden">
            <Skeleton className="aspect-[16/9] w-full rounded-none" />
            <div className="flex flex-col gap-3 p-5">
              <Skeleton className="h-7 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="mt-2 h-11 w-full" />
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export function NoDealsMessage({ text }: { text: string }) {
  return (
    <Card className="flex flex-col items-start gap-3 p-6">
      <p className="font-semibold">{text}</p>
      <p className="text-fg-muted">
        There are no deals in this list right now. Search live prices for any route instead.
      </p>
      <Link href="/#flight-search" className={buttonClasses('primary', 'sm')}>
        <Icon name="search" /> Search flights
      </Link>
    </Card>
  );
}

const STEPS = [
  { icon: 'tag', text: 'Pick a deal and open it to see live fares for the same dates.' },
  { icon: 'search', text: 'Compare airlines, times and stops, or change the dates.' },
  { icon: 'headset', text: 'Send a callback request and a travel agent confirms your booking.' },
] as const;

/** Sidebar for deal pages: how a deal turns into a booking, and the other deal types. */
export function DealSidebar({ current }: { current?: string }) {
  return (
    <>
      <Card className="overflow-hidden">
        <div className="bg-band p-6 text-band-fg">
          <p className="font-display text-lg font-bold text-white">How our deals work</p>
          <p className="mt-1 text-sm text-navy-100">No card details are taken on this website.</p>
        </div>
        <ol className="flex flex-col gap-4 p-6">
          {STEPS.map((s, i) => (
            <li key={s.icon} className="flex gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-link">
                <Icon name={s.icon} size={18} />
              </span>
              <p className="text-[0.9375rem] text-fg-muted">
                <span className="sr-only">Step {i + 1}: </span>
                {s.text}
              </p>
            </li>
          ))}
        </ol>
        <div className="px-6 pb-6">
          <Link href="/#flight-search" className={buttonClasses('cta', 'md', 'w-full')}>
            <Icon name="search" /> Search any route
          </Link>
        </div>
      </Card>
      <Card className="p-6">
        <p className="font-display text-lg font-bold">More deal types</p>
        <ul className="mt-3 flex flex-col divide-y divide-border">
          {DEAL_CATEGORIES.filter((c) => c.slug !== current).map((c) => (
            <li key={c.slug}>
              <Link
                href={urls.dealCategory(c.slug)}
                className="group/link flex items-center justify-between gap-3 py-3 font-semibold hover:text-link"
              >
                <span>
                  {c.name}
                  <span className="block text-sm font-normal text-fg-muted">{c.short}</span>
                </span>
                <Icon
                  name="chevron-right"
                  size={18}
                  className="shrink-0 text-fg-subtle transition-transform group-hover/link:translate-x-0.5"
                />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
