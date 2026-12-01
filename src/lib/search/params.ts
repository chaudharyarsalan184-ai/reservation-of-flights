/**
 * The ONE search-parameter format used everywhere: the search widget, route pages,
 * deal CTAs, legacy-URL redirects and the /api/search route handler.
 *
 *   /search/?trip=round&from=JFK&to=LHR&depart=2027-01-20&return=2027-01-27&adults=1&children=0&infants=0&cabin=economy
 *
 * Safe for client and server (no secrets). Deliberately free of zod so it adds almost nothing to
 * browser bundles; validation lives in parse.ts (server).
 */

export const CABINS = ['economy', 'premium-economy', 'business', 'first'] as const;
export type Cabin = (typeof CABINS)[number];

export const CABIN_LABELS: Record<Cabin, string> = {
  economy: 'Economy',
  'premium-economy': 'Premium Economy',
  business: 'Business',
  first: 'First',
};

export const TRIP_TYPES = ['round', 'oneway'] as const;
export type TripType = (typeof TRIP_TYPES)[number];

/** A validated search (see parse.ts for the validation rules). */
export interface FlightSearch {
  trip: TripType;
  from: string;
  to: string;
  depart: string;
  return?: string;
  adults: number;
  children: number;
  infants: number;
  cabin: Cabin;
}

/** Builds the canonical /search/ URL. Defaults are omitted to keep links short and stable. */
export function buildSearchUrl(
  s: Partial<FlightSearch> & Pick<FlightSearch, 'from' | 'to'>,
): string {
  const p = new URLSearchParams();
  const trip = s.trip ?? (s.return ? 'round' : 'oneway');
  p.set('trip', trip);
  p.set('from', s.from.toUpperCase());
  p.set('to', s.to.toUpperCase());
  if (s.depart) p.set('depart', s.depart);
  if (trip === 'round' && s.return) p.set('return', s.return);
  p.set('adults', String(s.adults ?? 1));
  if (s.children) p.set('children', String(s.children));
  if (s.infants) p.set('infants', String(s.infants));
  p.set('cabin', s.cabin ?? 'economy');
  return `/search/?${p.toString()}`;
}
