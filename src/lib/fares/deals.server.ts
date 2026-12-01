import 'server-only';
import { ROUTES, getCity } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import type { DealContent } from '@/lib/content/schema';
import { buildSearchUrl } from '@/lib/search/params';
import { getRouteSnapshot } from './store.server';

export interface LiveDeal {
  deal: DealContent;
  fromName: string;
  toName: string;
  fromIata: string;
  toIata: string;
  price: number;
  currency: string;
  carrier: string;
  stops: number;
  depart: string;
  return: string;
  checkedAt: string;
  /** Snapshot expiry: after this the price is no longer shown (Offer.validThrough). */
  validThrough: string;
  searchUrl: string;
}

const MAX_AGE_MS = 36 * 3_600_000;

/** A deal with a fresh, real price, or null (then it is hidden from listings). */
export function resolveDeal(deal: DealContent): LiveDeal | null {
  if (deal.status !== 'active') return null;
  const route = ROUTES.find((r) => r.slug === deal.route);
  const snap = route ? getRouteSnapshot(route.slug) : null;
  const sample = snap?.samples[deal.sample];
  if (!route || !snap || !sample?.cheapest) return null;
  if (sample.depart <= new Date().toISOString().slice(0, 10)) return null; // departure date passed
  return {
    deal,
    fromName: getCity(route.from)?.name ?? route.from,
    toName: getCity(route.to)?.name ?? route.to,
    fromIata: route.fromIata,
    toIata: route.toIata,
    price: sample.cheapest.price,
    currency: sample.currency,
    carrier: sample.cheapest.carrier,
    stops: sample.cheapest.stops,
    depart: sample.depart,
    return: sample.return,
    checkedAt: snap.checkedAt,
    validThrough: new Date(Date.parse(snap.checkedAt) + MAX_AGE_MS).toISOString(),
    searchUrl: buildSearchUrl({
      trip: 'round',
      from: route.fromIata,
      to: route.toIata,
      depart: sample.depart,
      return: sample.return,
      adults: 1,
      cabin: 'economy',
    }),
  };
}

export function liveDeals(category?: string): LiveDeal[] {
  return content
    .deals()
    .filter((d) => !category || d.category === category)
    .map(resolveDeal)
    .filter((d): d is LiveDeal => d !== null)
    .sort((a, b) => a.price - b.price);
}
