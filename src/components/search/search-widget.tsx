'use client';

import { clsx } from 'clsx';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { buttonClasses } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { buildSearchUrl, type Cabin, type FlightSearch } from '@/lib/search/params';
import { AirportCombobox, airportValue, type AirportValue } from './airport-combobox';
import { DateRangePicker } from './date-range-picker';
import { TravelersPicker, type Travelers } from './travelers-picker';

type Trip = 'round' | 'oneway' | 'multi';
type Errors = Partial<Record<'from' | 'to' | 'depart' | 'ret', string>>;

interface Query {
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

/**
 * Grid classes per layout. All breakpoints are container queries on the form itself.
 * - stacked: hero card / sidebar, one field per row.
 * - bar: results page, one row from 90rem.
 * - hero: home page, compact on phones (swap button overlaps the From/To fields, travelers and
 *   search share a row) and one row from 56rem, so the whole form fits on the first screen.
 */
const LAYOUTS = {
  stacked: {
    grid: 'mt-4 gap-4 @md:grid-cols-2',
    fromTo: 'gap-4 @md:col-span-2',
    swap: '@md:mb-0.5',
    dates: '@md:col-span-2',
    travelers: '@md:col-span-2',
    submit: '@md:col-span-2',
  },
  bar: {
    grid: 'mt-4 gap-4 @md:grid-cols-2 @[90rem]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,1.15fr)_auto] @[90rem]:items-start',
    // In the wide bar layout the From/swap/To fields join the parent grid directly.
    fromTo: 'gap-4 @md:col-span-2 @[90rem]:col-span-1 @[90rem]:contents',
    swap: '@[90rem]:mt-7',
    dates: '',
    travelers: '',
    submit: '@md:col-span-2 @[90rem]:col-span-1 @[90rem]:mt-7 @[90rem]:w-auto',
  },
  hero: {
    grid: 'mt-3 grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-3 @md:grid-cols-2 @md:gap-4 @[56rem]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,1.3fr)_auto] @[56rem]:items-start',
    fromTo: 'col-span-2 gap-3 @md:gap-4 @[56rem]:col-span-1 @[56rem]:contents',
    // Phones: the swap button floats on the right, straddling the From and To inputs.
    swap: 'absolute top-[4.4rem] right-3 z-10 shadow-sm @md:static @md:mb-0.5 @md:shadow-none @[56rem]:mt-7 @[56rem]:mb-0',
    dates: 'col-span-2 @md:col-span-1',
    travelers: 'col-span-2 min-w-0 @md:col-span-1',
    submit: 'col-span-2 self-end @[56rem]:col-span-1 @[56rem]:mt-7 @[56rem]:w-auto',
  },
} as const;

/**
 * Flight search widget: trip type, airport autocomplete, date range, travelers and cabin,
 * and validation. Navigates to /search/ with the canonical parameters.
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
  layout?: 'stacked' | 'bar' | 'hero';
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
    const search: Query = {
      trip,
      from: from!.iata,
      to: to!.iata,
      depart: depart!,
      ...(trip === 'round' ? { return: ret! } : {}),
      ...travelers,
    };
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
  const hero = layout === 'hero';
  const L = LAYOUTS[layout];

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
        bar || hero ? 'p-4 sm:p-5' : 'p-5 sm:p-6',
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
            className="relative inline-flex min-h-11 cursor-pointer items-center rounded-full border border-border-strong px-4 text-sm font-semibold has-checked:border-primary has-checked:bg-primary-soft has-checked:text-link has-focus-visible:ring-4 has-focus-visible:ring-primary/25"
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
          <div className={clsx('grid', L.grid)}>
            <div
              className={clsx(
                'relative grid @md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @md:items-end',
                L.fromTo,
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
                  'grid size-11 place-items-center self-end justify-self-center rounded-full border border-border-strong bg-surface text-fg-muted hover:border-primary hover:text-link',
                  L.swap,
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
            <div className={L.dates}>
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
            <div className={L.travelers}>
              <TravelersPicker value={travelers} onChange={setTravelers} />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className={buttonClasses('cta', 'lg', clsx('w-full', L.submit))}
            >
              <Icon name="search" />
              {submitting ? (
                'Searching…'
              ) : hero ? (
                <>
                  <span className="hidden @[56rem]:inline @[84rem]:hidden">Search</span>
                  <span className="@[56rem]:hidden @[84rem]:inline">Search flights</span>
                </>
              ) : (
                'Search flights'
              )}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
