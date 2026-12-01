import 'server-only';
import { getStoredSearch } from '@/lib/api/search-store.server';
import type { RawOffer } from '@/lib/api/mappers';
import type { FlightOffer } from '@/lib/api/types';
import type { FlightSearch } from '@/lib/search/params';

/**
 * Booking sessions (per server instance, in memory). A session pins one offer from a
 * server-side search, so the booking request always uses the server's copy of the itinerary
 * and price: nothing price-related is ever accepted from the browser.
 * One container on Dokploy, so memory is enough; use Redis if the app is scaled out.
 */

export interface BookingSession {
  id: string;
  createdAt: number;
  expires: number;
  search: FlightSearch;
  offer: FlightOffer;
  raw: RawOffer;
  status: 'open' | 'submitted';
  reference?: string;
  submittedAt?: string;
  dryRun?: boolean;
}

const TTL_MS = 60 * 60_000;
const SUBMITTED_TTL_MS = 24 * 60 * 60_000;

const g = globalThis as unknown as { __rofBookings?: Map<string, BookingSession> };
const sessions = (g.__rofBookings ??= new Map());

function prune() {
  const now = Date.now();
  for (const [id, s] of sessions) if (s.expires < now) sessions.delete(id);
}

export type CreateResult =
  | { ok: true; session: BookingSession }
  | { ok: false; reason: 'search-expired' | 'offer-not-found' };

export function createSession(searchId: string, offerId: string): CreateResult {
  prune();
  const stored = getStoredSearch(searchId);
  if (!stored) return { ok: false, reason: 'search-expired' };
  const offer = stored.result.offers.find((o) => o.id === offerId);
  const raw = stored.result.rawById.get(offerId);
  if (!offer || !raw) return { ok: false, reason: 'offer-not-found' };
  const now = Date.now();
  const session: BookingSession = {
    id: crypto.randomUUID(),
    createdAt: now,
    expires: now + TTL_MS,
    search: stored.search,
    offer,
    raw,
    status: 'open',
  };
  sessions.set(session.id, session);
  return { ok: true, session };
}

export function getSession(id: string): BookingSession | null {
  const s = sessions.get(id);
  if (!s || s.expires < Date.now()) return null;
  return s;
}

export function markSubmitted(id: string, reference: string, dryRun: boolean) {
  const s = sessions.get(id);
  if (!s) return;
  s.status = 'submitted';
  s.reference = reference;
  s.submittedAt = new Date().toISOString();
  s.dryRun = dryRun;
  s.expires = Date.now() + SUBMITTED_TTL_MS;
}
