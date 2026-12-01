import 'server-only';
import { serverEnv } from '@/lib/env.server';
import type { FlightSearch } from '@/lib/search/params';
import { mapSearchResponse } from './mappers';
import type { RawOffer } from './mappers';
import { FlightApiError } from './types';
import type { FlightOffer, LocationSuggestion } from './types';

/**
 * Server-only client for the SkyFaresHub API (https://api.skyfareshub.com).
 *
 * Verified behaviour (live probe, 2026-12-01):
 *   POST /date            works. Supplier "TravelBind". ~7 s per search, ~100 offers.
 *                         Supports adults, children, infants, returnDate. Prices in USD.
 *                         IGNORES cabin (travelClass / cabinClass / class all return Economy)
 *                         and nonStop. Total price covers all passengers.
 *   GET  /citySearch      returns 500 "Failed to fetch locations" -> local airport index is used.
 *   POST /flightprice     returns 500 "Failed to price flight offers" -> not used.
 *   POST /api/consumer/bookings  creates a CRM booking request (not probed, to avoid test records).
 * Auth: header `x-website-id` (+ `websiteId` in POST bodies, as the old client did).
 */

const SEARCH_TIMEOUT_MS = 45_000;
const DEFAULT_TIMEOUT_MS = 20_000;

function requireWebsiteId(): string {
  if (!serverEnv.websiteId) {
    throw new FlightApiError('NOT_CONFIGURED', 'SKYFARES_WEBSITE_ID is not set');
  }
  return serverEnv.websiteId;
}

async function request<T>(
  path: string,
  init: {
    method: 'GET' | 'POST';
    body?: Record<string, unknown>;
    timeoutMs?: number;
    query?: Record<string, string>;
  },
): Promise<T> {
  const websiteId = requireWebsiteId();
  const url = new URL(path, `${serverEnv.apiUrl}/`);
  for (const [k, v] of Object.entries(init.query ?? {})) url.searchParams.set(k, v);

  let res: Response;
  try {
    res = await fetch(url, {
      method: init.method,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'x-website-id': websiteId,
      },
      body: init.body ? JSON.stringify({ ...init.body, websiteId }) : undefined,
      signal: AbortSignal.timeout(init.timeoutMs ?? DEFAULT_TIMEOUT_MS),
      cache: 'no-store',
    });
  } catch (err) {
    if (err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      throw new FlightApiError('TIMEOUT', `Timed out calling ${path}`);
    }
    throw new FlightApiError('NETWORK', `Network error calling ${path}`);
  }

  if (res.status === 429) throw new FlightApiError('RATE_LIMITED', 'Rate limited', 429);
  if (res.status === 401 || res.status === 403) {
    throw new FlightApiError('UNAUTHORIZED', `Website ID rejected (${res.status})`, res.status);
  }

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new FlightApiError('BAD_RESPONSE', `Non-JSON response from ${path}`, res.status);
  }
  if (!res.ok) {
    const msg = (body as { message?: string })?.message ?? `HTTP ${res.status}`;
    throw new FlightApiError('UPSTREAM', `${path}: ${msg}`, res.status);
  }
  return body as T;
}

export interface SearchResult {
  offers: FlightOffer[];
  /** Raw supplier offers keyed by offer id. Server-side only: needed to create a booking request. */
  rawById: Map<string, RawOffer>;
  skipped: number;
  /** ISO timestamp of when the API answered */
  fetchedAt: string;
}

export async function searchFlights(search: FlightSearch): Promise<SearchResult> {
  const body: Record<string, unknown> = {
    departure: search.depart,
    locationDeparture: search.from,
    locationArrival: search.to,
    adults: String(search.adults),
  };
  if (search.children) body.children = String(search.children);
  if (search.infants) body.infants = String(search.infants);
  if (search.trip === 'round' && search.return) body.returnDate = search.return;

  const json = await request<unknown>('date', {
    method: 'POST',
    body,
    timeoutMs: SEARCH_TIMEOUT_MS,
  });
  const { offers, raw, skipped } = mapSearchResponse(json);
  return { offers, rawById: raw, skipped, fetchedAt: new Date().toISOString() };
}

/**
 * Remote location search. Currently broken upstream (500), so callers should prefer
 * the local airport index (src/lib/search/airports.ts) and treat this as optional.
 */
export async function searchLocationsRemote(keyword: string): Promise<LocationSuggestion[]> {
  const json = await request<{
    data?: {
      iataCode?: string;
      name?: string;
      subType?: string;
      address?: { cityName?: string; countryName?: string };
    }[];
  }>('citySearch', { method: 'GET', query: { keyword }, timeoutMs: 8000 });
  return (json.data ?? [])
    .filter((l) => l.iataCode)
    .map((l) => ({
      iata: l.iataCode!,
      name: l.name ?? '',
      city: l.address?.cityName ?? l.name ?? '',
      country: l.address?.countryName ?? '',
      kind: l.subType === 'CITY' ? 'city' : 'airport',
    }));
}

/**
 * Booking REQUEST (callback flow). Deliberately has no payment fields: card data must
 * never reach our backend or the CRM. Payment is added later via a tokenising provider.
 * The full payload is assembled in Phase 5 (src/lib/booking).
 */
export interface BookingRequestPayload {
  flight: Record<string, unknown>;
  searchParams: Record<string, unknown>;
  passengers: Record<string, unknown>[];
  contactDetails: { email: string; phone: string; [k: string]: unknown };
  outboundFlight: Record<string, unknown> | null;
  returnFlight: Record<string, unknown> | null;
}

// Matches cardNumber, cardHolderName, cvv, cvc, expiryMonth, paymentData, pan... but not "company".
const FORBIDDEN_KEYS = /card|cvv|cvc|expir|payment|^pan$/i;

function assertNoPaymentData(value: unknown, path = 'payload'): void {
  if (!value || typeof value !== 'object') return;
  for (const [k, v] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.test(k)) {
      throw new Error(`Refusing to send payment-like field "${path}.${k}" to the booking API`);
    }
    assertNoPaymentData(v, `${path}.${k}`);
  }
}

export async function createBookingRequest(payload: BookingRequestPayload) {
  assertNoPaymentData(payload);
  return request<{ pnr?: string; referenceNo?: string; status?: string; [k: string]: unknown }>(
    'api/consumer/bookings',
    { method: 'POST', body: payload as unknown as Record<string, unknown>, timeoutMs: 30_000 },
  );
}
