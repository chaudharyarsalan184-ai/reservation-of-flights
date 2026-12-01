'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { clsx } from 'clsx';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { airlineName } from '@content/airline-index';
import { buttonClasses } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import type { FlightOffer } from '@/lib/api/types';
import { formatDuration, formatPrice } from '@/lib/format';
import { CABIN_LABELS, type FlightSearch } from '@/lib/search/params';
import { FlightCard } from './flight-card';

type Sort = 'best' | 'cheapest' | 'fastest';
type Window = 'night' | 'morning' | 'afternoon' | 'evening';

const WINDOWS: { id: Window; label: string; from: number; to: number }[] = [
  { id: 'night', label: 'Night (12am–6am)', from: 0, to: 6 },
  { id: 'morning', label: 'Morning (6am–12pm)', from: 6, to: 12 },
  { id: 'afternoon', label: 'Afternoon (12pm–6pm)', from: 12, to: 18 },
  { id: 'evening', label: 'Evening (6pm–12am)', from: 18, to: 24 },
];

const PAGE = 20;

interface Filters {
  stops: Set<number>; // 0, 1, 2 (= 2+)
  airlines: Set<string>; // empty = all
  maxPrice: number | null;
  maxHours: number | null;
  outWindows: Set<Window>;
  retWindows: Set<Window>;
}

const emptyFilters = (): Filters => ({
  stops: new Set(),
  airlines: new Set(),
  maxPrice: null,
  maxHours: null,
  outWindows: new Set(),
  retWindows: new Set(),
});

type Status =
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'done'; searchId: string; offers: FlightOffer[]; fetchedAt: string };

const hourOf = (localIso: string) => Number(localIso.slice(11, 13));
const inWindows = (hour: number, ws: Set<Window>) =>
  !ws.size || WINDOWS.some((w) => ws.has(w.id) && hour >= w.from && hour < w.to);
const totalMinutes = (o: FlightOffer) => o.itineraries.reduce((s, it) => s + it.durationMinutes, 0);
const maxStops = (o: FlightOffer) => Math.max(...o.itineraries.map((it) => it.stops));

function apiQuery(s: FlightSearch) {
  const p = new URLSearchParams({
    trip: s.trip,
    from: s.from,
    to: s.to,
    depart: s.depart,
    adults: String(s.adults),
    children: String(s.children),
    infants: String(s.infants),
    cabin: s.cabin,
  });
  if (s.trip === 'round' && s.return) p.set('return', s.return);
  return `/api/search/?${p}`;
}

function toggle<T>(set: Set<T>, v: T) {
  const next = new Set(set);
  if (next.has(v)) next.delete(v);
  else next.add(v);
  return next;
}

export function SearchResults({ search }: { search: FlightSearch }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [sort, setSort] = useState<Sort>('best');
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [shown, setShown] = useState(PAGE);
  const [selecting, setSelecting] = useState<string | null>(null);
  const [selectError, setSelectError] = useState<string | null>(null);
  const travelers = search.adults + search.children + search.infants;
  const query = apiQuery(search);

  useEffect(() => {
    let cancelled = false;
    const ctrl = new AbortController();
    (async () => {
      try {
        const res = await fetch(query, { signal: ctrl.signal });
        const body = (await res.json()) as {
          searchId?: string;
          offers?: FlightOffer[];
          fetchedAt?: string;
          error?: string;
          message?: string;
        };
        if (cancelled) return;
        if (!res.ok || !body.offers || !body.searchId) {
          setStatus({
            kind: 'error',
            code: body.error ?? 'UPSTREAM',
            message: body.message ?? 'Flight search is unavailable right now.',
          });
          return;
        }
        setStatus({
          kind: 'done',
          searchId: body.searchId,
          offers: body.offers,
          fetchedAt: body.fetchedAt ?? '',
        });
        setFilters(emptyFilters());
        setShown(PAGE);
      } catch (err) {
        if (!cancelled && (err as Error).name !== 'AbortError') {
          setStatus({
            kind: 'error',
            code: 'NETWORK',
            message: 'We could not reach our flight search. Check your connection and try again.',
          });
        }
      }
    })();
    return () => {
      cancelled = true;
      ctrl.abort();
    };
  }, [query, attempt]);

  const offers = useMemo(() => (status.kind === 'done' ? status.offers : []), [status]);

  const facets = useMemo(() => {
    const airlines = new Map<string, number>();
    let minPrice = Infinity;
    let maxPrice = 0;
    let maxH = 0;
    const stopCounts = [0, 0, 0];
    for (const o of offers) {
      const p = o.price.total;
      minPrice = Math.min(minPrice, p);
      maxPrice = Math.max(maxPrice, p);
      maxH = Math.max(
        maxH,
        Math.ceil(Math.max(...o.itineraries.map((it) => it.durationMinutes)) / 60),
      );
      airlines.set(o.validatingCarrier, Math.min(airlines.get(o.validatingCarrier) ?? Infinity, p));
      stopCounts[Math.min(maxStops(o), 2)]!++;
    }
    return {
      airlines: [...airlines.entries()].sort((a, b) => a[1] - b[1]),
      minPrice: Number.isFinite(minPrice) ? Math.floor(minPrice) : 0,
      maxPrice: Math.ceil(maxPrice),
      maxHours: maxH,
      stopCounts,
    };
  }, [offers]);

  const filtered = useMemo(() => {
    const list = offers.filter((o) => {
      if (filters.stops.size && !filters.stops.has(Math.min(maxStops(o), 2))) return false;
      if (filters.airlines.size && !filters.airlines.has(o.validatingCarrier)) return false;
      if (filters.maxPrice !== null && o.price.total > filters.maxPrice) return false;
      if (
        filters.maxHours !== null &&
        o.itineraries.some((it) => it.durationMinutes > filters.maxHours! * 60)
      )
        return false;
      if (!inWindows(hourOf(o.itineraries[0]!.segments[0]!.departLocal), filters.outWindows))
        return false;
      const ret = o.itineraries[1];
      if (ret && !inWindows(hourOf(ret.segments[0]!.departLocal), filters.retWindows)) return false;
      return true;
    });
    if (!list.length) return list;
    const prices = list.map((o) => o.price.total);
    const mins = list.map(totalMinutes);
    const [pMin, pMax, dMin, dMax] = [
      Math.min(...prices),
      Math.max(...prices),
      Math.min(...mins),
      Math.max(...mins),
    ];
    const score = (o: FlightOffer) =>
      0.65 * ((o.price.total - pMin) / (pMax - pMin || 1)) +
      0.3 * ((totalMinutes(o) - dMin) / (dMax - dMin || 1)) +
      0.05 * maxStops(o);
    const sorted = [...list];
    if (sort === 'cheapest')
      sorted.sort((a, b) => a.price.total - b.price.total || totalMinutes(a) - totalMinutes(b));
    else if (sort === 'fastest')
      sorted.sort((a, b) => totalMinutes(a) - totalMinutes(b) || a.price.total - b.price.total);
    else sorted.sort((a, b) => score(a) - score(b));
    return sorted;
  }, [offers, filters, sort]);

  const cheapestId = useMemo(
    () => [...filtered].sort((a, b) => a.price.total - b.price.total)[0]?.id,
    [filtered],
  );
  const fastestId = useMemo(
    () => [...filtered].sort((a, b) => totalMinutes(a) - totalMinutes(b))[0]?.id,
    [filtered],
  );

  const activeCount =
    filters.stops.size +
    filters.airlines.size +
    filters.outWindows.size +
    filters.retWindows.size +
    (filters.maxPrice !== null ? 1 : 0) +
    (filters.maxHours !== null ? 1 : 0);

  const select = useCallback(
    async (offer: FlightOffer) => {
      if (status.kind !== 'done') return;
      setSelecting(offer.id);
      setSelectError(null);
      try {
        const res = await fetch('/api/booking/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ searchId: status.searchId, offerId: offer.id }),
        });
        const body = (await res.json()) as { id?: string; message?: string };
        if (!res.ok || !body.id)
          throw new Error(body.message ?? 'We could not open this flight. Please try again.');
        router.push(`/booking/${body.id}/`);
      } catch (err) {
        setSelectError((err as Error).message);
        setSelecting(null);
      }
    },
    [status, router],
  );

  /* ------------------------------------------------------------ states */

  if (status.kind === 'loading') {
    return (
      <div aria-busy="true" aria-live="polite">
        <p className="mb-4 flex items-center gap-2 font-semibold">
          <span
            className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent"
            aria-hidden
          />
          Searching live fares… this can take up to 15 seconds.
        </p>
        <div className="grid gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div
              key={i}
              className="rounded-[var(--radius-card)] border border-border bg-surface p-5"
              aria-hidden
            >
              <div className="grid grid-cols-[1fr_auto_1fr] gap-6">
                <div className="h-12 skeleton rounded-lg" />
                <div className="h-12 w-32 skeleton rounded-lg" />
                <div className="h-12 skeleton rounded-lg" />
              </div>
              <div className="mt-4 h-10 w-40 skeleton rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (status.kind === 'error') {
    const busy = status.code === 'RATE_LIMITED';
    return (
      <div
        role="alert"
        className="rounded-[var(--radius-card)] border border-danger-600/30 bg-danger-50 p-6 text-danger-700"
      >
        <p className="flex items-center gap-2 font-display text-lg font-bold">
          <Icon name="alert" size={22} />{' '}
          {busy ? 'Too many searches right now' : 'We couldn’t load flights'}
        </p>
        <p className="mt-2">{status.message}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setStatus({ kind: 'loading' });
              setAttempt((a) => a + 1);
            }}
            className={buttonClasses('primary', 'sm')}
          >
            Try again
          </button>
          <Link href="/contact-us/" className={buttonClasses('secondary', 'sm')}>
            Ask an agent instead
          </Link>
        </div>
      </div>
    );
  }

  if (!offers.length) {
    return (
      <div className="rounded-[var(--radius-card)] border border-border bg-surface p-6">
        <p className="font-display text-lg font-bold">No flights found for these dates</p>
        <p className="mt-2 text-fg-muted">
          Try different dates or a nearby airport. Our agents can also search routes our website
          doesn&apos;t cover.
        </p>
        <Link href="/contact-us/" className={buttonClasses('secondary', 'sm', 'mt-4')}>
          Ask an agent
        </Link>
      </div>
    );
  }

  /* ----------------------------------------------------------- filters */

  const filterPanel = (
    <div className="flex flex-col gap-6">
      <fieldset>
        <legend className="mb-2 font-semibold">Stops</legend>
        {(['Nonstop', '1 stop', '2+ stops'] as const).map((label, i) => (
          <label key={label} className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={filters.stops.has(i)}
              disabled={!facets.stopCounts[i]}
              onChange={() => setFilters((f) => ({ ...f, stops: toggle(f.stops, i) }))}
              className="size-5 accent-[var(--primary)]"
            />
            <span className={clsx('flex-1', !facets.stopCounts[i] && 'text-fg-subtle')}>
              {label}
            </span>
            <span className="text-sm text-fg-subtle tabular-nums">{facets.stopCounts[i]}</span>
          </label>
        ))}
      </fieldset>

      <div>
        <label htmlFor="max-price" className="mb-2 flex justify-between font-semibold">
          Max price
          <span className="font-normal text-fg-muted tabular-nums">
            {formatPrice(filters.maxPrice ?? facets.maxPrice)}
          </span>
        </label>
        <input
          id="max-price"
          type="range"
          min={facets.minPrice}
          max={facets.maxPrice}
          step={Math.max(1, Math.round((facets.maxPrice - facets.minPrice) / 100))}
          value={filters.maxPrice ?? facets.maxPrice}
          onChange={(e) =>
            setFilters((f) => ({
              ...f,
              maxPrice: Number(e.target.value) >= facets.maxPrice ? null : Number(e.target.value),
            }))
          }
          className="h-11 w-full accent-[var(--primary)]"
        />
      </div>

      <div>
        <label htmlFor="max-duration" className="mb-2 flex justify-between font-semibold">
          Max trip length (each way)
          <span className="font-normal text-fg-muted">
            {formatDuration((filters.maxHours ?? facets.maxHours) * 60)}
          </span>
        </label>
        <input
          id="max-duration"
          type="range"
          min={1}
          max={facets.maxHours}
          value={filters.maxHours ?? facets.maxHours}
          onChange={(e) =>
            setFilters((f) => ({
              ...f,
              maxHours: Number(e.target.value) >= facets.maxHours ? null : Number(e.target.value),
            }))
          }
          className="h-11 w-full accent-[var(--primary)]"
        />
      </div>

      {(
        [
          ['outWindows', 'Departure time'],
          ...(search.trip === 'round' ? [['retWindows', 'Return departure time']] : []),
        ] as [keyof Filters, string][]
      ).map(([key, legend]) => (
        <fieldset key={key}>
          <legend className="mb-2 font-semibold">{legend}</legend>
          {WINDOWS.map((w) => (
            <label key={w.id} className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={(filters[key] as Set<Window>).has(w.id)}
                onChange={() =>
                  setFilters((f) => ({ ...f, [key]: toggle(f[key] as Set<Window>, w.id) }))
                }
                className="size-5 accent-[var(--primary)]"
              />
              {w.label}
            </label>
          ))}
        </fieldset>
      ))}

      <fieldset>
        <legend className="mb-2 font-semibold">Airlines</legend>
        {facets.airlines.map(([code, from]) => (
          <label key={code} className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={filters.airlines.has(code)}
              onChange={() => setFilters((f) => ({ ...f, airlines: toggle(f.airlines, code) }))}
              className="size-5 accent-[var(--primary)]"
            />
            <span className="min-w-0 flex-1 truncate">{airlineName(code)}</span>
            <span className="text-sm text-fg-muted tabular-nums">{formatPrice(from)}</span>
          </label>
        ))}
      </fieldset>

      {activeCount ? (
        <button
          type="button"
          onClick={() => setFilters(emptyFilters())}
          className="min-h-11 self-start font-semibold text-link hover:underline"
        >
          Clear all filters
        </button>
      ) : null}
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)]">
      <aside aria-label="Filters" className="hidden lg:block">
        <div className="sticky top-[calc(var(--header-h)+1rem)] max-h-[calc(100dvh-var(--header-h)-2rem)] overflow-y-auto rounded-[var(--radius-card)] border border-border bg-surface p-5">
          <p className="mb-4 font-display text-lg font-bold">Filter results</p>
          {filterPanel}
        </div>
      </aside>

      <div className="min-w-0">
        {search.cabin !== 'economy' ? (
          <div className="mb-4 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-[0.9375rem] text-navy-800">
            <p className="font-semibold">Showing economy fares</p>
            <p className="mt-1">
              Our online search prices economy only. For {CABIN_LABELS[search.cabin].toLowerCase()},
              choose any flight below and mention it in your request, or{' '}
              <Link href="/contact-us/" className="font-semibold text-link underline">
                ask an agent for a quote
              </Link>
              .
            </p>
          </div>
        ) : null}

        <div className="sticky top-[var(--header-h)] z-20 -mx-1 mb-4 flex flex-wrap items-center justify-between gap-3 bg-bg/95 px-1 py-2 backdrop-blur">
          <p className="text-sm text-fg-muted" aria-live="polite">
            <span className="font-semibold text-fg">{filtered.length}</span> of {offers.length}{' '}
            flights
          </p>
          <div className="flex items-center gap-2">
            <Dialog.Root>
              <Dialog.Trigger className={buttonClasses('secondary', 'sm', 'lg:hidden')}>
                <Icon name="menu" size={18} /> Filters{activeCount ? ` (${activeCount})` : ''}
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-navy-950/50 data-[state=open]:animate-fade-in" />
                <Dialog.Content
                  aria-describedby={undefined}
                  className="fixed inset-y-0 right-0 z-50 flex w-[min(24rem,100vw)] flex-col bg-surface shadow-raised data-[state=open]:animate-drawer-in"
                >
                  <div className="flex h-16 items-center justify-between border-b border-border px-4">
                    <Dialog.Title className="font-display text-lg font-bold">Filters</Dialog.Title>
                    <Dialog.Close
                      aria-label="Close filters"
                      className="grid size-11 place-items-center rounded-full hover:bg-bg-muted"
                    >
                      <Icon name="x" size={22} />
                    </Dialog.Close>
                  </div>
                  <div className="flex-1 overflow-y-auto p-5">{filterPanel}</div>
                  <div className="border-t border-border p-4">
                    <Dialog.Close className={buttonClasses('primary', 'md', 'w-full')}>
                      Show {filtered.length} flights
                    </Dialog.Close>
                  </div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            <label className="sr-only" htmlFor="sort">
              Sort by
            </label>
            <select
              id="sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="min-h-11 rounded-full border border-border-strong bg-surface pr-9 pl-4 text-sm font-semibold"
            >
              <option value="best">Best</option>
              <option value="cheapest">Cheapest</option>
              <option value="fastest">Fastest</option>
            </select>
          </div>
        </div>

        {selectError ? (
          <p
            role="alert"
            className="mb-4 rounded-2xl border border-danger-600/30 bg-danger-50 p-4 font-medium text-danger-700"
          >
            {selectError}{' '}
            {selectError.includes('expired') ? (
              <button type="button" className="underline" onClick={() => router.refresh()}>
                Search again
              </button>
            ) : null}
          </p>
        ) : null}

        {filtered.length ? (
          <ol className="grid gap-4">
            {filtered.slice(0, shown).map((o) => (
              <li key={o.id}>
                <FlightCard
                  offer={o}
                  travelers={travelers}
                  onSelect={select}
                  selecting={selecting === o.id}
                  badge={
                    o.id === cheapestId ? 'Cheapest' : o.id === fastestId ? 'Fastest' : undefined
                  }
                />
              </li>
            ))}
          </ol>
        ) : (
          <div className="rounded-[var(--radius-card)] border border-border bg-surface p-6">
            <p className="font-semibold">No flights match these filters.</p>
            <button
              type="button"
              onClick={() => setFilters(emptyFilters())}
              className="mt-2 font-semibold text-link hover:underline"
            >
              Clear all filters
            </button>
          </div>
        )}

        {filtered.length > shown ? (
          <button
            type="button"
            onClick={() => setShown((n) => n + PAGE)}
            className={buttonClasses('secondary', 'md', 'mx-auto mt-6 flex')}
          >
            Show more flights ({filtered.length - shown} more)
          </button>
        ) : null}

        <p className="mt-6 text-sm text-fg-muted">
          Prices are totals for {travelers} traveler{travelers > 1 ? 's' : ''} including taxes, in
          US dollars. Fares can change until your booking is confirmed by an agent. Times shown are
          local to each airport.
        </p>
      </div>
    </div>
  );
}
