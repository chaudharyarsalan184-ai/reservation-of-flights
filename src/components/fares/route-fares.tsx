import Link from 'next/link';
import { connection } from 'next/server';
import { airlineName } from '@content/airline-index';
import { buttonClasses } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Badge, Skeleton } from '@/components/ui/primitives';
import { cachedCheapestSample } from '@/lib/fares/cached.server';
import { SAMPLE_KEYS, SAMPLE_LABELS } from '@/lib/fares/sample-dates';
import { getRouteSnapshot } from '@/lib/fares/store.server';
import { formatCheckedDate, formatDuration, formatLocalDate, formatPrice } from '@/lib/format';
import { buildSearchUrl } from '@/lib/search/params';
import type { Route } from '@content/catalog';

/**
 * Deals on a route page: the cheapest fare we saw for each of the three sampled date pairs,
 * as cards whose "View deal" opens live search for exactly those dates. Rendered at request
 * time (connection()) inside <Suspense>. No fresh data -> no price, never a stale or made-up one.
 */
export async function RouteFares({
  route,
  fromName,
  toName,
}: {
  route: Route;
  fromName: string;
  toName: string;
}) {
  await connection();
  const snap = getRouteSnapshot(route.slug);

  if (!snap) {
    return (
      <div className="rounded-[var(--radius-card)] border border-border bg-surface p-6">
        <p className="font-semibold">We haven&apos;t checked fares for this route in the last day.</p>
        <p className="mt-1 text-fg-muted">
          Search your dates to see live prices from {fromName} to {toName}.
        </p>
        <Link
          href={buildSearchUrl({ from: route.fromIata, to: route.toIata })}
          className={buttonClasses('cta', 'md', 'mt-4')}
        >
          <Icon name="search" /> Search live fares
        </Link>
      </div>
    );
  }

  const rows = SAMPLE_KEYS.map((key) => ({ key, s: snap.samples[key] })).filter((r) => r.s);
  const carriers = [...new Set(rows.flatMap((r) => r.s!.carriers))].slice(0, 8);
  const lowest = Math.min(...rows.map((r) => r.s!.cheapest?.price ?? Infinity));

  return (
    <div className="flex flex-col gap-4">
      <ul className="grid gap-4 md:grid-cols-3">
        {rows.map(({ key, s }) => {
          const c = s!.cheapest;
          const best = c !== null && c.price === lowest;
          return (
            <li key={key}>
              <article
                className={`relative flex h-full flex-col rounded-[var(--radius-card)] border bg-surface p-5 shadow-card ${best ? 'border-primary ring-2 ring-primary/15' : 'border-border'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-fg-muted">{SAMPLE_LABELS[key]}</p>
                  {best ? <Badge tone="coral">Lowest fare</Badge> : null}
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-fg-muted">
                  <Icon name="calendar" size={16} />
                  {formatLocalDate(s!.depart, { weekday: undefined })} –{' '}
                  {formatLocalDate(s!.return, { weekday: undefined })}
                </p>
                {c ? (
                  <>
                    <p className="mt-3 text-xs text-fg-subtle">Round trip from, per adult</p>
                    <p className="font-display text-3xl font-extrabold tabular-nums">
                      {formatPrice(c.price, s!.currency)}
                    </p>
                    <p className="mt-1 flex-1 text-sm text-fg-muted">
                      {airlineName(c.carrier)} ·{' '}
                      {c.stops === 0 ? 'Nonstop' : `${c.stops} stop${c.stops > 1 ? 's' : ''}`} ·{' '}
                      {formatDuration(c.outboundMinutes)} out
                    </p>
                  </>
                ) : (
                  <p className="mt-3 flex-1 text-sm text-fg-muted">No fare found for these dates.</p>
                )}
                <Link
                  href={buildSearchUrl({
                    from: route.fromIata,
                    to: route.toIata,
                    depart: s!.depart,
                    return: s!.return,
                  })}
                  className={buttonClasses(best ? 'cta' : 'primary', 'md', 'mt-4 w-full')}
                >
                  View deal <Icon name="arrow-right" size={18} />
                </Link>
              </article>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-fg-muted">
        Lowest round-trip economy fare for 1 adult, taxes included, for a 7-night trip. Prices last
        checked on <time dateTime={snap.checkedAt}>{formatCheckedDate(snap.checkedAt)}</time>; fares
        change constantly and the live search shows what is bookable now.
        {carriers.length ? (
          <>
            {' '}
            <span className="font-semibold text-fg">Airlines in these results:</span>{' '}
            {carriers.map((c) => airlineName(c)).join(', ')}.
          </>
        ) : null}
        {rows.some((r) => r.s!.fastestNonstopMinutes)
          ? ` Fastest nonstop we saw: ${formatDuration(Math.min(...rows.map((r) => r.s!.fastestNonstopMinutes ?? Infinity)))}.`
          : ''}
      </p>
    </div>
  );
}

export function RouteFaresSkeleton() {
  return (
    <ul className="grid gap-4 md:grid-cols-3" aria-busy="true" aria-label="Loading deals">
      {[0, 1, 2].map((i) => (
        <li key={i} className="rounded-[var(--radius-card)] border border-border bg-surface p-5">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="mt-3 h-4 w-2/3" />
          <Skeleton className="mt-4 h-9 w-1/2" />
          <Skeleton className="mt-3 h-4 w-3/4" />
          <Skeleton className="mt-4 h-11 w-full" />
        </li>
      ))}
    </ul>
  );
}

/** "From $412" for route cards; renders nothing when there's no fresh sample. */
export async function FromPrice({ route, className }: { route: string; className?: string }) {
  const best = await cachedCheapestSample(route);
  if (!best?.cheapest) return null;
  return (
    <span className={className}>
      <span className="text-sm text-fg-muted">Round trip from </span>
      <span className="font-display font-extrabold tabular-nums">
        {formatPrice(best.cheapest.price, best.currency)}
      </span>
    </span>
  );
}
