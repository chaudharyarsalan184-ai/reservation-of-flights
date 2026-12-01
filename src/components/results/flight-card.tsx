'use client';

import { clsx } from 'clsx';
import { useId, useState } from 'react';
import { airlineName } from '@content/airline-index';
import { buttonClasses } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import type { FlightOffer, Itinerary } from '@/lib/api/types';
import {
  dayOffset,
  formatDuration,
  formatLocalDate,
  formatLocalTime,
  formatPrice,
} from '@/lib/format';

function stopsLabel(it: Itinerary) {
  if (it.stops === 0) return 'Nonstop';
  return `${it.stops} stop${it.stops > 1 ? 's' : ''} · ${it.layovers.map((l) => l.airport).join(', ')}`;
}

function Leg({ it, label }: { it: Itinerary; label: string }) {
  const first = it.segments[0]!;
  const last = it.segments[it.segments.length - 1]!;
  const plus = dayOffset(first.departLocal, last.arriveLocal);
  const carriers = [...new Set(it.segments.map((s) => s.carrier))];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-5">
      <div className="min-w-0">
        <p className="text-xs font-semibold tracking-wide text-fg-subtle uppercase">{label}</p>
        <p className="font-display text-xl font-bold tabular-nums sm:text-2xl">
          {formatLocalTime(first.departLocal)}
        </p>
        <p className="truncate text-sm text-fg-muted">
          {first.from} · {formatLocalDate(first.departLocal, { weekday: undefined })}
        </p>
      </div>
      <div className="flex w-24 flex-col items-center text-center sm:w-40">
        <span className="text-xs text-fg-muted">{formatDuration(it.durationMinutes)}</span>
        <span aria-hidden className="relative my-1.5 h-px w-full bg-border-strong">
          {it.layovers.map((l, i) => (
            <span
              key={l.airport + i}
              className="absolute top-1/2 size-2 -translate-y-1/2 rounded-full border-2 border-surface bg-warning-600"
              style={{ left: `${((i + 1) / (it.layovers.length + 1)) * 100}%` }}
            />
          ))}
        </span>
        <span
          className={clsx(
            'text-xs font-medium',
            it.stops ? 'text-warning-600' : 'text-success-700',
          )}
        >
          {stopsLabel(it)}
        </span>
      </div>
      <div className="min-w-0 text-right">
        <p className="text-xs font-semibold tracking-wide text-fg-subtle uppercase">
          {carriers.map(airlineName).join(' + ')}
        </p>
        <p className="font-display text-xl font-bold tabular-nums sm:text-2xl">
          {formatLocalTime(last.arriveLocal)}
          {plus > 0 ? (
            <sup
              className="ml-0.5 text-xs font-semibold text-coral-700"
              aria-label={`arrives ${plus} day${plus > 1 ? 's' : ''} later`}
            >
              +{plus}
            </sup>
          ) : null}
        </p>
        <p className="truncate text-sm text-fg-muted">
          {last.to} · {formatLocalDate(last.arriveLocal, { weekday: undefined })}
        </p>
      </div>
    </div>
  );
}

function LegDetails({ it, label }: { it: Itinerary; label: string }) {
  return (
    <div>
      <p className="font-semibold">
        {label} · {formatDuration(it.durationMinutes)} total
      </p>
      <ol className="mt-3 flex flex-col gap-3">
        {it.segments.map((s, i) => (
          <li key={s.flightNumber + s.departLocal}>
            <div className="flex gap-3 rounded-xl bg-bg-subtle p-3 text-sm">
              <Icon name="plane" size={18} className="mt-0.5 shrink-0 text-primary" />
              <div className="min-w-0">
                <p className="font-semibold">
                  {formatLocalTime(s.departLocal)} {s.from} → {formatLocalTime(s.arriveLocal)}{' '}
                  {s.to}
                  <span className="ml-1 font-normal text-fg-muted">
                    ({formatLocalDate(s.departLocal)})
                  </span>
                </p>
                <p className="text-fg-muted">
                  {airlineName(s.carrier)} {s.flightNumber}
                  {s.operatingCarrier !== s.carrier
                    ? ` · operated by ${airlineName(s.operatingCarrier)}`
                    : ''}
                  {s.aircraft ? ` · ${s.aircraft}` : ''} · {s.cabin}
                  {s.baggage ? ` · checked bags: ${s.baggage.replace('Pcs', 'piece(s)')}` : ''}
                </p>
              </div>
            </div>
            {it.layovers[i] ? (
              <p className="flex items-center gap-2 px-3 pt-2 text-sm text-warning-600">
                <Icon name="clock" size={16} />
                {formatDuration(it.layovers[i]!.minutes)} layover in {it.layovers[i]!.airport}
                {it.layovers[i]!.minutes >= 8 * 60 ? ' (long layover)' : ''}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
      {it.hasAirportChange ? (
        <p className="mt-2 flex items-center gap-2 text-sm font-medium text-danger-700">
          <Icon name="alert" size={16} /> This trip changes airports during a connection.
        </p>
      ) : null}
    </div>
  );
}

export function FlightCard({
  offer,
  travelers,
  onSelect,
  selecting,
  badge,
}: {
  offer: FlightOffer;
  travelers: number;
  onSelect: (offer: FlightOffer) => void;
  selecting: boolean;
  badge?: string;
}) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const labels = offer.itineraries.length > 1 ? ['Depart', 'Return'] : ['Depart'];
  const adult = offer.price.perTraveler.find((t) => t.type === 'ADULT');

  return (
    <article className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface shadow-card transition-shadow hover:shadow-raised">
      <div className="flex flex-col gap-5 p-4 sm:p-5 lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-col gap-4">
          {badge ? (
            <span className="self-start rounded-full bg-success-50 px-2.5 py-1 text-xs font-semibold text-success-700">
              {badge}
            </span>
          ) : null}
          {offer.itineraries.map((it, i) => (
            <Leg key={i} it={it} label={labels[i]!} />
          ))}
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-border pt-4 lg:w-52 lg:flex-col lg:items-end lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
          <div className="lg:text-right">
            <p className="font-display text-2xl font-extrabold tabular-nums">
              {formatPrice(offer.price.total, offer.price.currency)}
            </p>
            <p className="text-xs text-fg-muted">
              {travelers > 1 && adult
                ? `${formatPrice(adult.total, offer.price.currency)} per adult · `
                : ''}
              total incl. taxes
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelect(offer)}
            disabled={selecting}
            className={buttonClasses('cta', 'md', 'shrink-0')}
            aria-label={`Select ${offer.itineraries.map((it) => `${it.segments[0]!.from} to ${it.segments.at(-1)!.to}`).join(', return ')} for ${formatPrice(offer.price.total, offer.price.currency)}`}
          >
            {selecting ? 'Opening…' : 'Select'}
          </button>
        </div>
      </div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={detailsId}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-11 w-full items-center justify-center gap-1.5 border-t border-border bg-bg-subtle text-sm font-semibold text-link hover:bg-bg-muted"
      >
        {open ? 'Hide flight details' : 'Flight details'}
        <Icon
          name="chevron-down"
          size={16}
          className={clsx('transition-transform', open && 'rotate-180')}
        />
      </button>
      <div
        id={detailsId}
        hidden={!open}
        className="grid gap-6 border-t border-border p-4 sm:p-5 md:grid-cols-2"
      >
        {offer.itineraries.map((it, i) => (
          <LegDetails key={i} it={it} label={labels[i]!} />
        ))}
        <div className="text-sm text-fg-muted md:col-span-2">
          Price breakdown: base fare {formatPrice(offer.price.base, offer.price.currency, 2)} +
          taxes and fees {formatPrice(offer.price.taxes, offer.price.currency, 2)} ={' '}
          {formatPrice(offer.price.total, offer.price.currency, 2)} for {travelers} traveler
          {travelers > 1 ? 's' : ''}. An agent confirms the final fare by phone before anything is
          booked.
        </div>
      </div>
    </article>
  );
}
