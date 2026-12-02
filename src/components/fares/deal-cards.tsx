import Link from 'next/link';
import { airlineName } from '@content/airline-index';
import { buttonClasses } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Badge, Card, CardGrid, Skeleton } from '@/components/ui/primitives';
import { DEAL_CATEGORIES, urls } from '@/lib/catalog';
import { cachedLiveDeals } from '@/lib/fares/cached.server';
import type { LiveDeal } from '@/lib/fares/deals.server';
import { formatCheckedDate, formatLocalDate, formatPrice } from '@/lib/format';

/**
 * Deal card: route, airline, cabin, "from" price, travel dates and when the price was checked.
 * The CTA opens live search with exactly these dates, route, cabin and passengers.
 */
export function DealCard({ d, showCategory }: { d: LiveDeal; showCategory?: boolean }) {
  const category = DEAL_CATEGORIES.find((c) => c.slug === d.deal.category);
  return (
    <Card interactive className="flex h-full flex-col p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-sm font-bold text-link">
          {d.fromIata} → {d.toIata}
        </span>
        {showCategory && category ? (
          <Badge tone="coral">{category.name}</Badge>
        ) : (
          <Badge>Economy</Badge>
        )}
      </div>
      <Link
        href={urls.deal(d.deal.category, d.deal.slug)}
        className="mt-2 font-display text-lg leading-snug font-bold hover:text-link"
      >
        {d.fromName} to {d.toName}
      </Link>
      <p className="mt-1 text-sm text-fg-muted">
        {airlineName(d.carrier)} ·{' '}
        {d.stops === 0 ? 'Nonstop' : `${d.stops} stop${d.stops > 1 ? 's' : ''}`} · Round trip
      </p>
      <p className="mt-3 flex items-center gap-1.5 text-sm text-fg-muted">
        <Icon name="calendar" size={16} />
        {formatLocalDate(d.depart)} – {formatLocalDate(d.return)}
      </p>
      <div className="mt-4 flex flex-1 items-end justify-between gap-3">
        <div>
          <p className="text-xs text-fg-subtle">From, per adult</p>
          <p className="font-display text-2xl font-extrabold tabular-nums">
            {formatPrice(d.price, d.currency)}
          </p>
        </div>
        <Link href={d.searchUrl} className={buttonClasses('cta', 'sm')}>
          See fares
        </Link>
      </div>
      <p className="mt-3 border-t border-border pt-3 text-xs text-fg-subtle">
        Checked <time dateTime={d.checkedAt}>{formatCheckedDate(d.checkedAt)}</time> · prices change
        constantly
      </p>
    </Card>
  );
}

/** Live deal grid (cached, refreshed every 15 minutes; see cached.server.ts). Renders `empty` when no deal currently has a fresh price. */
export async function DealGrid({
  category,
  limit,
  showCategory,
  scrollOnMobile,
  empty,
}: {
  category?: string;
  limit?: number;
  showCategory?: boolean;
  scrollOnMobile?: boolean;
  empty?: React.ReactNode;
}) {
  const deals = (await cachedLiveDeals(category)).slice(0, limit);
  if (!deals.length) return <>{empty ?? null}</>;
  return (
    <CardGrid preset="cards" scrollOnMobile={scrollOnMobile}>
      {deals.map((d) => (
        <li key={d.deal.slug}>
          <DealCard d={d} showCategory={showCategory} />
        </li>
      ))}
    </CardGrid>
  );
}

export function DealGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <CardGrid preset="cards">
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <Card className="flex flex-col gap-3 p-5" aria-hidden>
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-10 w-full" />
          </Card>
        </li>
      ))}
    </CardGrid>
  );
}

export function NoDealsMessage({ text }: { text: string }) {
  return (
    <Card className="flex flex-col items-start gap-3 p-6">
      <p className="font-semibold">{text}</p>
      <p className="text-fg-muted">
        We only show fares we have checked in the last day and a half. Search live prices for any
        route instead.
      </p>
      <Link href="/#flight-search" className={buttonClasses('primary', 'sm')}>
        <Icon name="search" /> Search flights
      </Link>
    </Card>
  );
}
