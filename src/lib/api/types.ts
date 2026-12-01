/**
 * Normalised flight types used by the UI. Client-safe (no secrets, no raw API payloads).
 *
 * Times: the API returns LOCAL airport wall-clock times with a misleading "+00:00" offset
 * (verified 2026-12-01: BA182 JFK 23:20 -> LHR 11:10 = 6h50). We therefore keep times as
 * offset-less local ISO strings ("2027-01-20T23:20") and NEVER pass them through `new Date()`
 * for display, which would shift them by the viewer's timezone.
 */

export interface FlightSegment {
  /** Marketing carrier IATA code, e.g. "BA" */
  carrier: string;
  operatingCarrier: string;
  flightNumber: string;
  aircraft: string | null;
  from: string;
  to: string;
  /** Local wall-clock time at the departure airport, "YYYY-MM-DDTHH:mm" */
  departLocal: string;
  /** Local wall-clock time at the arrival airport, "YYYY-MM-DDTHH:mm" */
  arriveLocal: string;
  /** "Economy", "Business"... as reported by the supplier */
  cabin: string;
  bookingClass: string | null;
  /** Checked baggage allowance as reported, e.g. "0 Pcs", "1 Pcs", "23 Kg" */
  baggage: string | null;
}

export interface Layover {
  airport: string;
  /** Exact: both times are local to the same airport. */
  minutes: number;
}

export interface Itinerary {
  /** Total journey time in minutes (supplier-calculated, timezone-aware). */
  durationMinutes: number;
  stops: number;
  segments: FlightSegment[];
  layovers: Layover[];
  /** True when any connection is in a different airport than the arrival (airport change). */
  hasAirportChange: boolean;
}

export type TravelerType = 'ADULT' | 'CHILD' | 'HELD_INFANT' | 'SEATED_INFANT';

export interface PriceBreakdown {
  currency: string;
  /** Grand total for all passengers */
  total: number;
  base: number;
  taxes: number;
  perTraveler: { type: TravelerType; total: number; base: number | null }[];
}

export interface FlightOffer {
  /** Unique within one search response only */
  id: string;
  source: string;
  validatingCarrier: string;
  itineraries: Itinerary[];
  price: PriceBreakdown;
  seatsAvailable: number | null;
  /** True when every segment is published as checked-bags-included */
  includedCheckedBagsOnly: boolean;
}

export interface LocationSuggestion {
  iata: string;
  name: string;
  city: string;
  country: string;
  kind: 'airport' | 'city';
}

export type ApiErrorCode =
  | 'NOT_CONFIGURED'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'NETWORK'
  | 'UNAUTHORIZED'
  | 'UPSTREAM'
  | 'BAD_RESPONSE';

export class FlightApiError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'FlightApiError';
  }
}
