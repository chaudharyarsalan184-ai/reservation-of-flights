'use client';

import { clsx } from 'clsx';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useSyncExternalStore, type FormEvent } from 'react';
import { buttonClasses } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { localToday } from '@/lib/dates';
import { buildSearchUrl, type Cabin, type FlightSearch } from '@/lib/search/params';
import { AirportCombobox, airportValue, type AirportValue } from './airport-combobox';
import { DateRangePicker } from './date-range-picker';
import { TravelersPicker, travelersSummary, type Travelers } from './travelers-picker';

type Trip = 'round' | 'oneway' | 'multi';
type Errors = Partial<Record<'from' | 'to' | 'depart' | 'ret', string>>;

const RECENT_KEY = 'rof:recent-searches';
const MAX_RECENT = 4;

interface Recent {
  trip: 'round' | 'oneway';
  from: string;
  to: string;
  depart: string;
  return?: string;
  adults: number;
  children: number;
  infants: number;
  cabin: Cabin;
}

function parseRecent(raw: string): Recent[] {
  try {
    const list = JSON.parse(raw) as Recent[];
    // Only read the clock when there is something to filter: on the server the list is always
    // empty, and reading the time during prerender is not allowed with Cache Components.
    if (!Array.isArray(list) || !list.length) return [];
    const today = localToday();
    return list.filter((r) => r.depart >= today).slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

const subscribeStorage = (cb: () => void) => {
  window.addEventListener('storage', cb);
  return () => window.removeEventListener('storage', cb);
};

function saveRecent(r: Recent) {
  try {
    const list = parseRecent(localStorage.getItem(RECENT_KEY) ?? '[]').filter(
      (x) =>
        !(x.from === r.from && x.to === r.to && x.depart === r.depart && x.return === r.return),
    );
    localStorage.setItem(RECENT_KEY, JSON.stringify([r, ...list].slice(0, MAX_RECENT)));
  } catch {
    /* storage unavailable (private mode) */
  }
}

/**
 * Flight search widget: trip type, airport autocomplete, date range, travelers and cabin,
 * validation and recent searches. Navigates to /search/ with the canonical parameters.
 * `layout="bar"` is the wide horizontal version used on the results page.
 */
export function SearchWidget({
  initial,
  layout = 'stacked',
  title,
  id = 'flight-search',
  className,
}: {
  initial?: Partial<FlightSearch>;
  layout?: 'stacked' | 'bar';
  title?: string;
  id?: string;
  className?: string;
}) {
  const router = useRouter();
  const [trip, setTrip] = useState<Trip>(initial?.trip ?? 'round');
  const [from, setFrom] = useState<AirportValue | null>(airportValue(initial?.from));
  const [to, setTo] = useState<AirportValue | null>(airportValue(initial?.to));
  const [depart, setDepart] = useState<string | null>(initial?.depart ?? null);
  const [ret, setRet] = useState<string | null>(initial?.return ?? null);
  const [travelers, setTravelers] = useState<Travelers>({
    adults: initial?.adults ?? 1,
    children: initial?.children ?? 0,
    infants: initial?.infants ?? 0,
    cabin: initial?.cabin ?? 'economy',
  });
  const [errors, setErrors] = useState<Errors>({});
  const recentRaw = useSyncExternalStore(
    subscribeStorage,
    () => localStorage.getItem(RECENT_KEY) ?? '[]',
    () => '[]',
  );
  const recent = useMemo(() => parseRecent(recentRaw), [recentRaw]);
  const [submitting, setSubmitting] = useState(false);

  function swap() {
    setFrom(to);
    setTo(from);
  }

  function validate(): Errors {
    const e: Errors = {};
    if (!from) e.from = 'Choose where you are flying from';
    if (!to) e.to = 'Choose where you are flying to';
    if (from && to && from.iata === to.iata) e.to = 'Choose a different destination';
    if (!depart) e.depart = 'Choose a departure date';
    if (trip === 'round' && !ret) e.ret = 'Choose a return date';
    if (trip === 'round' && depart && ret && ret < depart) e.ret = 'Return must be after departure';
    return e;
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (trip === 'multi') return;
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;
    const search: Recent = {
      trip,
      from: from!.iata,
      to: to!.iata,
      depart: depart!,
      ...(trip === 'round' ? { return: ret! } : {}),
      ...travelers,
    };
    saveRecent(search);
    setSubmitting(true);
    router.push(buildSearchUrl(search));
  }

  // Leaving the page resets the button (e.g. when going back).
  useEffect(() => {
    const reset = () => setSubmitting(false);
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);

  const bar = layout === 'bar';

  return (
    <form
      id={id}
      onSubmit={onSubmit}
      noValidate
      aria-label={title ?? 'Search flights'}
      className={clsx(
        'rounded-[var(--radius-card)] bg-surface text-fg shadow-raised',
        // Layout responds to the widget's own width (hero card, sidebar or full-width bar).
        '@container',
        bar ? 'p-4 sm:p-5' : 'p-5 sm:p-6',
        className,
      )}
    >
      {title ? <h2 className="mb-4 font-display text-xl font-bold">{title}</h2> : null}

      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Trip type</legend>
        {(
          [
            ['round', 'Round trip'],
            ['oneway', 'One way'],
            ['multi', 'Multi-city'],
          ] as const
        ).map(([value, text]) => (
          <label
            key={value}
            className="relative inline-flex min-h-11 cursor-pointer items-center rounded-full border border-border-strong px-4 text-sm font-semibold has-checked:border-primary has-checked:bg-primary-soft has-checked:text-primary has-focus-visible:ring-4 has-focus-visible:ring-primary/25"
          >
            <input
              type="radio"
              name={`${id}-trip`}
              value={value}
              checked={trip === value}
              onChange={() => {
                setTrip(value);
                if (value === 'oneway') setRet(null);
              }}
              className="sr-only"
            />
            {text}
          </label>
        ))}
      </fieldset>

      {trip === 'multi' ? (
        <div className="mt-5 rounded-2xl border border-border bg-bg-subtle p-5">
          <p className="font-semibold">Planning a multi-city trip?</p>
          <p className="mt-1 text-[0.9375rem] text-fg-muted">
            Our online search covers one-way and round trips. For trips with several stops, an agent
            will build and price the itinerary for you.
          </p>
          <Link href="/contact-us/" className={buttonClasses('cta', 'md', 'mt-4')}>
            Request a multi-city quote
          </Link>
        </div>
      ) : (
        <>
          <div
            className={clsx(
              'mt-4 grid gap-4',
              bar
                ? '@md:grid-cols-2 @[90rem]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,1.15fr)_auto] @[90rem]:items-start'
                : '@md:grid-cols-2',
            )}
          >
            <div
              className={clsx(
                'relative grid gap-4 @md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @md:items-end',
                // In the wide bar layout the From/swap/To fields join the parent grid directly.
                bar ? '@md:col-span-2 @[90rem]:col-span-1 @[90rem]:contents' : '@md:col-span-2',
              )}
            >
              <AirportCombobox
                label="From"
                icon="takeoff"
                value={from}
                onChange={setFrom}
                error={errors.from}
              />
              <button
                type="button"
                onClick={swap}
                aria-label="Swap origin and destination"
                className={clsx(
                  'grid size-11 place-items-center self-end justify-self-center rounded-full border border-border-strong bg-surface text-fg-muted hover:border-primary hover:text-primary',
                  bar && '@[90rem]:mt-7',
                  !bar && '@md:mb-0.5',
                )}
              >
                <Icon name="swap" size={18} className="rotate-90 @md:rotate-0" />
              </button>
              <AirportCombobox
                label="To"
                icon="landing"
                value={to}
                onChange={setTo}
                error={errors.to}
              />
            </div>
            <div className={clsx(!bar && '@md:col-span-2')}>
              <DateRangePicker
                trip={trip}
                depart={depart}
                ret={ret}
                onChange={({ depart: d, ret: r }) => {
                  setDepart(d);
                  setRet(r);
                  setErrors((e) => ({ ...e, depart: undefined, ret: undefined }));
                }}
                errors={{ depart: errors.depart, ret: errors.ret }}
              />
            </div>
            <div className={clsx(!bar && '@md:col-span-2')}>
              <TravelersPicker value={travelers} onChange={setTravelers} />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className={buttonClasses(
                'cta',
                'lg',
                clsx(
                  'w-full',
                  bar
                    ? '@md:col-span-2 @[90rem]:col-span-1 @[90rem]:mt-7 @[90rem]:w-auto'
                    : '@md:col-span-2',
                ),
              )}
            >
              <Icon name="search" />
              {submitting ? 'Searching…' : 'Search flights'}
            </button>
          </div>

          {recent.length && !bar ? (
            <div className="mt-4 border-t border-border pt-4">
              <p className="text-sm font-semibold text-fg-muted">Recent searches</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {recent.map((r) => (
                  <li key={`${r.from}-${r.to}-${r.depart}`}>
                    <Link
                      href={buildSearchUrl(r)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border px-3 text-sm hover:border-primary hover:text-primary"
                      title={travelersSummary(r)}
                    >
                      <span className="font-semibold">
                        {r.from} → {r.to}
                      </span>
                      <span className="text-fg-muted">{r.depart.slice(5).replace('-', '/')}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      )}
    </form>
  );
}
