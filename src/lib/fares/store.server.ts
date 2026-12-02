import 'server-only';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ROUTES } from '@/lib/catalog';
import { searchFlights } from '@/lib/api/skyfares.server';
import { FlightApiError } from '@/lib/api/types';
import { SAMPLE_KEYS, sampleDates, type SampleKey } from './sample-dates';
import { summarizeOffers, type SampleSummary } from './summarize';

/**
 * Daily fare samples for the top routes (owner decision, Phase 1):
 *   - only price-tracked routes, max 3 sampled dates each, refreshed every 24 h
 *   - one search at a time with a pause between calls; stop for an hour if rate-limited
 *   - pages show a price only if it was checked within MAX_AGE; otherwise no price at all
 *
 * Refreshing is lazy: the first page that reads the store starts the sampler, which then
 * re-checks hourly for snapshots older than 24 h. Snapshots persist to .data/fares.json so
 * a restart does not wipe them (mount /app/.data as a volume in Docker to keep them across deploys).
 */

export interface RouteSnapshot {
  route: string;
  checkedAt: string;
  samples: Partial<Record<SampleKey, SampleSummary>>;
}

const REFRESH_AFTER_MS = 24 * 3_600_000;
const MAX_AGE_MS = 36 * 3_600_000;
const PAUSE_BETWEEN_CALLS_MS = 2_000;
const RATE_LIMIT_BACKOFF_MS = 3_600_000;
const TICK_MS = 3_600_000;
const FILE = process.env.FARE_STORE_PATH || join(process.cwd(), '.data', 'fares.json');

type Store = Record<string, RouteSnapshot>;

const g = globalThis as unknown as {
  __rofFares?: { store: Store; running: boolean; started: boolean; pausedUntil: number };
};
const state = (g.__rofFares ??= { store: load(), running: false, started: false, pausedUntil: 0 });

function load(): Store {
  try {
    // Runtime data file, not a build input: exclude it from output file tracing.
    return existsSync(/*turbopackIgnore: true*/ FILE)
      ? (JSON.parse(readFileSync(/*turbopackIgnore: true*/ FILE, 'utf8')) as Store)
      : {};
  } catch {
    return {};
  }
}

function persist() {
  try {
    mkdirSync(dirname(FILE), { recursive: true });
    const tmp = `${FILE}.tmp`;
    writeFileSync(tmp, JSON.stringify(state.store));
    renameSync(tmp, FILE);
  } catch (err) {
    console.warn('[fares] could not persist snapshot store:', (err as Error).message);
  }
}

const samplingEnabled = () =>
  process.env.FARE_SAMPLING !== 'off' && process.env.NEXT_PHASE !== 'phase-production-build';

async function sampleRoute(slug: string): Promise<'ok' | 'rate-limited' | 'failed'> {
  const route = ROUTES.find((r) => r.slug === slug);
  if (!route) return 'failed';
  const samples: RouteSnapshot['samples'] = {};
  for (const key of SAMPLE_KEYS) {
    const dates = sampleDates(key);
    try {
      const { offers } = await searchFlights({
        trip: 'round',
        from: route.fromIata,
        to: route.toIata,
        depart: dates.depart,
        return: dates.return,
        adults: 1,
        children: 0,
        infants: 0,
        cabin: 'economy',
      });
      if (offers.length) samples[key] = summarizeOffers(offers, dates);
    } catch (err) {
      if (err instanceof FlightApiError && err.code === 'RATE_LIMITED') return 'rate-limited';
      console.warn(`[fares] ${slug} ${key} failed:`, (err as Error).message);
    }
    await new Promise((r) => setTimeout(r, PAUSE_BETWEEN_CALLS_MS));
  }
  if (!Object.keys(samples).length) return 'failed';
  state.store[slug] = { route: slug, checkedAt: new Date().toISOString(), samples };
  persist();
  return 'ok';
}

async function refreshStale() {
  if (state.running || !samplingEnabled() || Date.now() < state.pausedUntil) return;
  state.running = true;
  try {
    for (const r of ROUTES.filter((x) => x.priceTracked)) {
      const snap = state.store[r.slug];
      if (snap && Date.now() - Date.parse(snap.checkedAt) < REFRESH_AFTER_MS) continue;
      const result = await sampleRoute(r.slug);
      if (result === 'rate-limited') {
        state.pausedUntil = Date.now() + RATE_LIMIT_BACKOFF_MS;
        console.warn('[fares] rate limited; pausing sampling for 1 hour');
        break;
      }
    }
  } finally {
    state.running = false;
  }
}

/** Start the background sampler (called from instrumentation at server boot). */
export function startFareSampler() {
  ensureStarted();
}

function ensureStarted() {
  if (state.started || !samplingEnabled()) return;
  state.started = true;
  void refreshStale();
  setInterval(() => void refreshStale(), TICK_MS).unref?.();
}

/** Fresh snapshot for a route, or null (no price is shown when data is missing or too old). */
export function getRouteSnapshot(slug: string): RouteSnapshot | null {
  ensureStarted();
  const snap = state.store[slug];
  if (!snap || Date.now() - Date.parse(snap.checkedAt) > MAX_AGE_MS) return null;
  return snap;
}

/** Cheapest fresh sample for a route across the three dates. */
export function getCheapestSample(
  slug: string,
): (SampleSummary & { key: SampleKey; checkedAt: string }) | null {
  const snap = getRouteSnapshot(slug);
  if (!snap) return null;
  let best: (SampleSummary & { key: SampleKey; checkedAt: string }) | null = null;
  for (const key of SAMPLE_KEYS) {
    const s = snap.samples[key];
    if (s?.cheapest && (!best || s.cheapest.price < best.cheapest!.price))
      best = { ...s, key, checkedAt: snap.checkedAt };
  }
  return best;
}
