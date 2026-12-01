import { z } from 'zod';
import type { FlightOffer, FlightSegment, Itinerary, Layover, TravelerType } from './types';

/**
 * Raw response schemas for SkyFaresHub POST /date (TravelBind supplier, Amadeus-like shape).
 * Lenient on purpose: unknown fields pass through, optional fields may be missing,
 * and an offer that fails to parse is dropped rather than failing the whole search.
 */

const rawPoint = z.object({
  iataCode: z.string(),
  terminal: z.string().optional().nullable(),
  at: z.string(),
});

const rawSegment = z.object({
  departure: rawPoint,
  arrival: rawPoint,
  carrierCode: z.string(),
  number: z.union([z.string(), z.number()]).transform(String),
  aircraft: z.object({ code: z.string().nullable().optional() }).partial().optional().nullable(),
  operating: z.object({ carrierCode: z.string().optional() }).partial().optional().nullable(),
  cabin: z.string().optional().nullable(),
  bookingClass: z.string().optional().nullable(),
});

const rawSector = z
  .object({
    Baggage: z.string().nullable().optional(),
    CabinName: z.string().nullable().optional(),
  })
  .partial();

const money = z.union([z.string(), z.number()]).transform((v) => Number(v));

export const rawOfferSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  source: z.string().optional().default('unknown'),
  itineraries: z
    .array(z.object({ duration: z.string().optional(), segments: z.array(rawSegment).min(1) }))
    .min(1),
  price: z.object({
    currency: z.string().default('USD'),
    total: money,
    base: money.optional(),
    taxes: z.array(z.object({ amount: money })).optional(),
  }),
  pricingOptions: z
    .object({ includedCheckedBagsOnly: z.boolean().optional() })
    .partial()
    .optional(),
  validatingAirlineCodes: z.array(z.string()).optional(),
  travelerPricings: z
    .array(
      z.object({
        travelerType: z.string(),
        price: z.object({ total: money, base: money.optional() }),
      }),
    )
    .optional(),
  numberOfBookableSeats: z.number().optional().nullable(),
  _travelBindData: z
    .object({
      OutBound: z
        .object({ Sector: z.array(rawSector).optional() })
        .partial()
        .nullable()
        .optional(),
      InBound: z
        .object({ Sector: z.array(rawSector).optional() })
        .partial()
        .nullable()
        .optional(),
    })
    .partial()
    .optional()
    .nullable(),
});

export type RawOffer = z.infer<typeof rawOfferSchema>;

/** "2027-01-20T23:20:00.000+00:00" -> "2027-01-20T23:20" (local wall clock; offset is meaningless). */
export function toLocalIso(at: string): string {
  const m = at.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  if (!m) throw new Error(`Unrecognised timestamp: ${at}`);
  return `${m[1]}T${m[2]}`;
}

/** Minutes between two local wall-clock times at the SAME place. */
export function localDiffMinutes(fromLocal: string, toLocal: string): number {
  const a = Date.parse(`${fromLocal}:00Z`);
  const b = Date.parse(`${toLocal}:00Z`);
  return Math.round((b - a) / 60_000);
}

/** Supplier durations come as "34:25" (h:mm) or ISO "PT9H5M". Returns minutes or null. */
export function parseDuration(value: string | undefined): number | null {
  if (!value) return null;
  const hm = value.match(/^(\d+):(\d{2})$/);
  if (hm) return Number(hm[1]) * 60 + Number(hm[2]);
  const iso = value.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?$/);
  if (iso) return Number(iso[1] ?? 0) * 1440 + Number(iso[2] ?? 0) * 60 + Number(iso[3] ?? 0);
  return null;
}

const CABIN_CODES: Record<string, string> = {
  Y: 'Economy',
  W: 'Premium Economy',
  C: 'Business',
  J: 'Business',
  F: 'First',
};

const TRAVELER_TYPES = new Set<TravelerType>(['ADULT', 'CHILD', 'HELD_INFANT', 'SEATED_INFANT']);

function mapItinerary(
  raw: RawOffer['itineraries'][number],
  sectors: z.infer<typeof rawSector>[] | undefined,
): Itinerary {
  const segments: FlightSegment[] = raw.segments.map((s, i) => {
    const sector = sectors?.[i];
    return {
      carrier: s.carrierCode,
      operatingCarrier: s.operating?.carrierCode || s.carrierCode,
      flightNumber: `${s.carrierCode} ${s.number}`,
      aircraft: s.aircraft?.code || null,
      from: s.departure.iataCode,
      to: s.arrival.iataCode,
      departLocal: toLocalIso(s.departure.at),
      arriveLocal: toLocalIso(s.arrival.at),
      cabin: sector?.CabinName || CABIN_CODES[s.cabin ?? ''] || 'Economy',
      bookingClass: s.bookingClass || null,
      baggage: sector?.Baggage || null,
    };
  });

  const layovers: Layover[] = [];
  let hasAirportChange = false;
  for (let i = 0; i < segments.length - 1; i++) {
    const arr = segments[i]!;
    const dep = segments[i + 1]!;
    if (arr.to !== dep.from) hasAirportChange = true;
    layovers.push({ airport: arr.to, minutes: localDiffMinutes(arr.arriveLocal, dep.departLocal) });
  }

  return {
    // Fallback only if the supplier omits the total: it ignores timezones, so it is approximate.
    durationMinutes:
      parseDuration(raw.duration) ??
      localDiffMinutes(segments[0]!.departLocal, segments[segments.length - 1]!.arriveLocal),
    stops: segments.length - 1,
    segments,
    layovers,
    hasAirportChange,
  };
}

export function mapOffer(raw: RawOffer): FlightOffer {
  const tb = raw._travelBindData;
  const itineraries = raw.itineraries.map((it, idx) =>
    mapItinerary(it, (idx === 0 ? tb?.OutBound : tb?.InBound)?.Sector),
  );
  const taxes = raw.price.taxes?.reduce((sum, t) => sum + t.amount, 0) ?? 0;
  const base = raw.price.base ?? raw.price.total - taxes;
  return {
    id: raw.id,
    source: raw.source,
    validatingCarrier: raw.validatingAirlineCodes?.[0] ?? itineraries[0]!.segments[0]!.carrier,
    itineraries,
    price: {
      currency: raw.price.currency,
      total: raw.price.total,
      base,
      taxes: Math.round((raw.price.total - base) * 100) / 100,
      perTraveler: (raw.travelerPricings ?? [])
        .filter((t) => TRAVELER_TYPES.has(t.travelerType as TravelerType))
        .map((t) => ({
          type: t.travelerType as TravelerType,
          total: t.price.total,
          base: t.price.base ?? null,
        })),
    },
    seatsAvailable: raw.numberOfBookableSeats ?? null,
    includedCheckedBagsOnly: raw.pricingOptions?.includedCheckedBagsOnly ?? false,
  };
}

/** Parses a whole /date response. Malformed offers are skipped and counted. */
export function mapSearchResponse(body: unknown): {
  offers: FlightOffer[];
  raw: Map<string, RawOffer>;
  skipped: number;
} {
  const list = Array.isArray(body)
    ? body
    : body && typeof body === 'object' && Array.isArray((body as { data?: unknown }).data)
      ? (body as { data: unknown[] }).data
      : [];
  const offers: FlightOffer[] = [];
  const raw = new Map<string, RawOffer>();
  let skipped = 0;
  for (const item of list) {
    const parsed = rawOfferSchema.safeParse(item);
    if (!parsed.success) {
      skipped++;
      continue;
    }
    try {
      const offer = mapOffer(parsed.data);
      offers.push(offer);
      raw.set(offer.id, parsed.data);
    } catch {
      skipped++;
    }
  }
  return { offers, raw, skipped };
}
