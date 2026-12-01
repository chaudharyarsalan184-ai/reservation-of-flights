import { airlineName } from '@content/airline-index';
import { Icon } from '@/components/ui/icon';
import type { FlightOffer, TravelerType } from '@/lib/api/types';
import {
  dayOffset,
  formatDuration,
  formatLocalDate,
  formatLocalTime,
  formatPrice,
} from '@/lib/format';

const TYPE_LABEL: Record<TravelerType, string> = {
  ADULT: 'Adult',
  CHILD: 'Child',
  HELD_INFANT: 'Infant (lap)',
  SEATED_INFANT: 'Infant (seat)',
};

/** Trip and price breakdown. Shared by the booking flow and the confirmation page. */
export function ItinerarySummary({ offer, travelers }: { offer: FlightOffer; travelers: number }) {
  const labels = offer.itineraries.length > 1 ? ['Depart', 'Return'] : ['Depart'];
  const byType = new Map<TravelerType, { count: number; total: number }>();
  for (const t of offer.price.perTraveler) {
    const e = byType.get(t.type) ?? { count: 0, total: 0 };
    byType.set(t.type, { count: e.count + 1, total: e.total + t.total });
  }
  const c = offer.price.currency;

  return (
    <div className="flex flex-col gap-5">
      {offer.itineraries.map((it, i) => {
        const first = it.segments[0]!;
        const last = it.segments.at(-1)!;
        const plus = dayOffset(first.departLocal, last.arriveLocal);
        return (
          <div key={i}>
            <p className="text-xs font-semibold tracking-wide text-fg-subtle uppercase">
              {labels[i]} · {formatLocalDate(first.departLocal)}
            </p>
            <p className="mt-1 font-display text-lg font-bold">
              {first.from} {formatLocalTime(first.departLocal)} → {last.to}{' '}
              {formatLocalTime(last.arriveLocal)}
              {plus > 0 ? <sup className="ml-0.5 text-xs text-coral-700">+{plus}</sup> : null}
            </p>
            <p className="text-sm text-fg-muted">
              {[...new Set(it.segments.map((s) => airlineName(s.carrier)))].join(' + ')} ·{' '}
              {formatDuration(it.durationMinutes)} ·{' '}
              {it.stops === 0
                ? 'Nonstop'
                : `${it.stops} stop${it.stops > 1 ? 's' : ''} (${it.layovers.map((l) => l.airport).join(', ')})`}
            </p>
            <p className="text-sm text-fg-subtle">
              {it.segments.map((s) => s.flightNumber).join(', ')}
            </p>
          </div>
        );
      })}

      <dl className="border-t border-border pt-4 text-[0.9375rem]">
        {[...byType.entries()].map(([type, v]) => (
          <div key={type} className="flex justify-between gap-3 py-1">
            <dt className="text-fg-muted">
              {v.count} × {TYPE_LABEL[type]}
            </dt>
            <dd className="tabular-nums">{formatPrice(v.total, c, 2)}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-3 py-1">
          <dt className="text-fg-muted">Base fare</dt>
          <dd className="tabular-nums">{formatPrice(offer.price.base, c, 2)}</dd>
        </div>
        <div className="flex justify-between gap-3 py-1">
          <dt className="text-fg-muted">Taxes and fees</dt>
          <dd className="tabular-nums">{formatPrice(offer.price.taxes, c, 2)}</dd>
        </div>
        <div className="mt-2 flex justify-between gap-3 border-t border-border pt-3 font-display text-lg font-extrabold">
          <dt>
            Total ({travelers} traveler{travelers > 1 ? 's' : ''})
          </dt>
          <dd className="tabular-nums">{formatPrice(offer.price.total, c, 2)}</dd>
        </div>
      </dl>
      <p className="flex gap-2 text-xs text-fg-muted">
        <Icon name="info" size={14} className="mt-0.5 shrink-0" />
        {/* TODO-OWNER: show the agency service fee here once the fee policy is set. */}
        Shown in US dollars. Fares can change until an agent confirms your booking. No hidden fees
        are added online.
      </p>
    </div>
  );
}
