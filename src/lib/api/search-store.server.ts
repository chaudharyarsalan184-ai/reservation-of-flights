import 'server-only';
import type { FlightSearch } from '@/lib/search/params';
import type { SearchResult } from './skyfares.server';
import { searchFlights } from './skyfares.server';

/**
 * In-memory store of recent searches (per server instance).
 *  - de-duplicates identical searches for 20 minutes (each upstream call takes ~7 s)
 *  - keeps raw supplier offers server-side so a booking request can reference
 *    `searchId + offerId` instead of trusting a price sent back by the browser.
 * One container on Dokploy, so in-memory is sufficient; move to Redis if scaled out.
 */
// Long enough to browse results and pick a flight; the agent re-confirms the fare by phone.
const TTL_MS = 20 * 60_000;
const MAX_ENTRIES = 200;

interface Entry {
  id: string;
  key: string;
  result: SearchResult;
  search: FlightSearch;
  expires: number;
}

const byKey = new Map<string, Entry>();
const byId = new Map<string, Entry>();
const inflight = new Map<string, Promise<Entry>>();

function keyOf(s: FlightSearch) {
  return [s.trip, s.from, s.to, s.depart, s.return ?? '', s.adults, s.children, s.infants].join(
    '|',
  );
}

function prune(now: number) {
  for (const [id, e] of byId) {
    if (e.expires < now || byId.size > MAX_ENTRIES) {
      byId.delete(id);
      if (byKey.get(e.key) === e) byKey.delete(e.key);
    }
  }
}

export async function runSearch(
  search: FlightSearch,
): Promise<{ searchId: string } & SearchResult> {
  const now = Date.now();
  prune(now);
  const key = keyOf(search);
  const cached = byKey.get(key);
  if (cached && cached.expires > now) return { searchId: cached.id, ...cached.result };

  let pending = inflight.get(key);
  if (!pending) {
    pending = searchFlights(search)
      .then((result) => {
        const entry: Entry = {
          id: crypto.randomUUID(),
          key,
          result,
          search,
          expires: Date.now() + TTL_MS,
        };
        byKey.set(key, entry);
        byId.set(entry.id, entry);
        return entry;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, pending);
  }
  const entry = await pending;
  return { searchId: entry.id, ...entry.result };
}

export function getStoredSearch(searchId: string) {
  const e = byId.get(searchId);
  return e && e.expires > Date.now() ? e : null;
}
