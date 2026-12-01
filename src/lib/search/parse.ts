import { z } from 'zod';
import { CABINS, TRIP_TYPES, type FlightSearch } from './params';

/** Validation for /search/ parameters (server side: API route and results page). */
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

// Keep the hand-written FlightSearch type in sync with the schema.
const _typeCheck: (v: z.infer<typeof searchParamsSchema>) => FlightSearch = (v) => v;
void _typeCheck;
