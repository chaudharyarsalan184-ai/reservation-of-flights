import Link from 'next/link';
import { connection } from 'next/server';
import { airlineName } from '@content/airline-index';
import { buttonClasses } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/primitives';
import { SAMPLE_KEYS, SAMPLE_LABELS } from '@/lib/fares/sample-dates';
import { cachedCheapestSample } from '@/lib/fares/cached.server';
import { getRouteSnapshot } from '@/lib/fares/store.server';
import { formatCheckedDate, formatDuration, formatLocalDate, formatPrice } from '@/lib/format';
import { buildSearchUrl } from '@/lib/search/params';
import type { Route } from '@content/catalog';

/**
 * Sampled fares for a route. Rendered at request time (connection()) inside <Suspense>,
 * streamed in the same HTML response. No fresh data -> no price, never a stale or made-up one.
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
        <p className="font-semibold">
          We haven&apos;t checked fares for this route in the last day.
        </p>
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

  return (
    <div className="flex flex-col gap-4">
      <div className="relative overflow-x-auto rounded-[var(--radius-card)] border border-border bg-surface">
        <table className="w-full min-w-[36rem] text-left text-[0.9375rem]">
          <caption className="px-5 pt-5 pb-3 text-left text-sm text-fg-muted">
            Lowest round-trip economy fare for 1 adult, taxes included, for a 7-night trip. Prices
            last checked on{' '}
            <time dateTime={snap.checkedAt}>{formatCheckedDate(snap.checkedAt)}</time>; fares change
            constantly.
          </caption>
          <thead className="border-y border-border bg-bg-subtle text-sm text-fg-muted">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">
                Departing
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Dates
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Lowest fare
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Airline · stops
              </th>
              <th scope="col" className="px-5 py-3">
                <span className="sr-only">Search</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map(({ key, s }) => (
              <tr key={key}>
                <th scope="row" className="px-5 py-4 font-semibold">
                  {SAMPLE_LABELS[key]}
                </th>
                <td className="px-5 py-4 whitespace-nowrap text-fg-muted">
                  {formatLocalDate(s!.depart, { weekday: undefined })} –{' '}
                  {formatLocalDate(s!.return, { weekday: undefined })}
                </td>
                <td className="px-5 py-4 font-display text-lg font-extrabold tabular-nums">
                  {s!.cheapest ? formatPrice(s!.cheapest.price, s!.currency) : '—'}
                </td>
                <td className="px-5 py-4 text-fg-muted">
                  {s!.cheapest
                    ? `${airlineName(s!.cheapest.carrier)} · ${s!.cheapest.stops === 0 ? 'nonstop' : `${s!.cheapest.stops} stop${s!.cheapest.stops > 1 ? 's' : ''}`}`
                    : '—'}
                </td>
                <td className="px-5 py-4 text-right">
                  <Link
                    href={buildSearchUrl({
                      from: route.fromIata,
                      to: route.toIata,
                      depart: s!.depart,
                      return: s!.return,
                    })}
                    className="inline-flex min-h-11 items-center gap-1 font-semibold whitespace-nowrap text-link hover:underline"
                  >
                    See live fares <Icon name="arrow-right" size={16} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {carriers.length ? (
        <p className="text-sm text-fg-muted">
          <span className="font-semibold text-fg">Airlines in these results:</span>{' '}
          {carriers.map((c) => airlineName(c)).join(', ')}.
          {rows.some((r) => r.s!.fastestNonstopMinutes)
            ? ` Fastest nonstop we saw: ${formatDuration(Math.min(...rows.map((r) => r.s!.fastestNonstopMinutes ?? Infinity)))}.`
            : ''}
        </p>
      ) : null}
    </div>
  );
}

export function RouteFaresSkeleton() {
  return (
    <div
      className="rounded-[var(--radius-card)] border border-border bg-surface p-5"
      aria-busy="true"
      aria-label="Loading fares"
    >
      <Skeleton className="h-4 w-3/4" />
      <div className="mt-5 grid gap-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    </div>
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
