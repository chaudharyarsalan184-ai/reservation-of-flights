import 'server-only';
import { ROUTES, getCity } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import type { DealContent, ImageSlot } from '@/lib/content/schema';
import { buildSearchUrl } from '@/lib/search/params';
import { sampleDates } from './sample-dates';
import { getRouteSnapshot } from './store.server';

export interface LiveDeal {
  deal: DealContent;
  fromName: string;
  toName: string;
  fromIata: string;
  toIata: string;
  /** Destination photo slot (from the city content), if one is set. */
  image: ImageSlot | null;
  depart: string;
  return: string;
  /** Fresh sampled fare, or null when we have no price checked recently (the card still links to live search). */
  fare: DealFare | null;
  searchUrl: string;
}

export interface DealFare {
  price: number;
  currency: string;
  carrier: string;
  stops: number;
  checkedAt: string;
  /** Snapshot expiry: after this the price is no longer shown (Offer.validThrough). */
  validThrough: string;
}

const MAX_AGE_MS = 36 * 3_600_000;

/**
 * An active deal, always shown. It carries a price only when we have a fresh sample; without one
 * the card shows the deal's dates and "View deal" opens live search for them (never a stale price).
 */
export function resolveDeal(deal: DealContent): LiveDeal | null {
  if (deal.status !== 'active') return null;
  const route = ROUTES.find((r) => r.slug === deal.route);
  if (!route) return null;
  const snap = getRouteSnapshot(route.slug);
  const sample = snap?.samples[deal.sample];
  const today = new Date().toISOString().slice(0, 10);
  const priced = snap && sample?.cheapest && sample.depart > today ? sample : null;
  const dates = priced ?? sampleDates(deal.sample);
  return {
    deal,
    fromName: getCity(route.from)?.name ?? route.from,
    toName: getCity(route.to)?.name ?? route.to,
    fromIata: route.fromIata,
    toIata: route.toIata,
    image: content.city(route.to)?.image ?? null,
    depart: dates.depart,
    return: dates.return,
    fare: priced
      ? {
          price: priced.cheapest!.price,
          currency: priced.currency,
          carrier: priced.cheapest!.carrier,
          stops: priced.cheapest!.stops,
          checkedAt: snap!.checkedAt,
          validThrough: new Date(Date.parse(snap!.checkedAt) + MAX_AGE_MS).toISOString(),
        }
      : null,
    searchUrl: buildSearchUrl({
      trip: 'round',
      from: route.fromIata,
      to: route.toIata,
      depart: dates.depart,
      return: dates.return,
      adults: 1,
      cabin: 'economy',
    }),
  };
}

export function liveDeals(category?: string): LiveDeal[] {
  return (
    content
      .deals()
      .filter((d) => !category || d.category === category)
      .map(resolveDeal)
      .filter((d): d is LiveDeal => d !== null)
      // Priced deals first (cheapest first), then the rest in content order.
      .sort((a, b) => (a.fare?.price ?? Infinity) - (b.fare?.price ?? Infinity))
  );
}
