import { z } from 'zod';

/**
 * The ONE search-parameter format used everywhere: the search widget, route pages,
 * deal CTAs, legacy-URL redirects and the /api/search route handler.
 *
 *   /search/?trip=round&from=JFK&to=LHR&depart=2027-01-20&return=2027-01-27&adults=1&children=0&infants=0&cabin=economy
 *
 * Safe for client and server (no secrets).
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

const iata = z
  .string()
  .trim()
  .regex(/^[A-Za-z]{3}$/, 'Use a 3-letter airport code')
  .transform((s) => s.toUpperCase());

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');

const count = (min: number, max: number) => z.coerce.number().int().min(min).max(max);

export const searchParamsSchema = z
  .object({
    trip: z.enum(TRIP_TYPES).default('round'),
    from: iata,
    to: iata,
    depart: isoDate,
    return: isoDate.optional(),
    adults: count(1, 9).default(1),
    children: count(0, 8).default(0),
    infants: count(0, 4).default(0),
    cabin: z.enum(CABINS).default('economy'),
  })
  .superRefine((v, ctx) => {
    if (v.from === v.to) {
      ctx.addIssue({ code: 'custom', path: ['to'], message: 'Origin and destination must differ' });
    }
    if (v.trip === 'round' && !v.return) {
      ctx.addIssue({ code: 'custom', path: ['return'], message: 'Choose a return date' });
    }
    if (v.return && v.return < v.depart) {
      ctx.addIssue({ code: 'custom', path: ['return'], message: 'Return must be after departure' });
    }
    if (v.infants > v.adults) {
      ctx.addIssue({ code: 'custom', path: ['infants'], message: 'One infant per adult' });
    }
    if (v.adults + v.children > 9) {
      ctx.addIssue({ code: 'custom', path: ['children'], message: 'Maximum 9 seated passengers' });
    }
  });

export type FlightSearch = z.infer<typeof searchParamsSchema>;

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

function toRecord(src: ParamSource): Record<string, string> {
  const out: Record<string, string> = {};
  if (src instanceof URLSearchParams) {
    src.forEach((v, k) => {
      if (v !== '') out[k] = v;
    });
  } else {
    for (const [k, v] of Object.entries(src)) {
      const value = Array.isArray(v) ? v[0] : v;
      if (value !== undefined && value !== '') out[k] = value;
    }
  }
  return out;
}

export function parseSearchParams(src: ParamSource) {
  const raw = toRecord(src);
  // A one-way trip ignores any stray return date.
  if (raw.trip === 'oneway') delete raw.return;
  return searchParamsSchema.safeParse(raw);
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
