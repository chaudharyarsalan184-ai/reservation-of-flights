import { NextResponse, type NextRequest } from 'next/server';
import { WORLD_AIRPORTS } from '@/lib/search/airports-all.server';
import { searchLocationsRemote } from '@/lib/api/skyfares.server';
import type { LocationSuggestion } from '@/lib/api/types';

/**
 * GET /api/locations/?q=lon
 * Searches the worldwide airport list (about 4,000 airports with scheduled service). The remote
 * /citySearch endpoint is tried only when local results are thin; it currently returns 500, so
 * failures are silent.
 */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') ?? '').trim().slice(0, 50);
  if (q.length < 2) return NextResponse.json({ results: [] });

  const local = WORLD_AIRPORTS.search(q, 8);
  let results: LocationSuggestion[] = local;

  if (local.length < 3 && q.length >= 3) {
    try {
      const remote = await searchLocationsRemote(q);
      const seen = new Set(local.map((l) => l.iata));
      results = [...local, ...remote.filter((r) => !seen.has(r.iata))].slice(0, 8);
    } catch {
      // Upstream location search unavailable: local results only.
    }
  }

  return NextResponse.json(
    { results },
    { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } },
  );
}
