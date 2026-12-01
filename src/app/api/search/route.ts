import { NextResponse, type NextRequest } from 'next/server';
import { parseSearchParams } from '@/lib/search/params';
import { runSearch } from '@/lib/api/search-store.server';
import { FlightApiError } from '@/lib/api/types';
import { clientIp, rateLimit } from '@/lib/rate-limit.server';

/**
 * GET /api/search/?trip=round&from=JFK&to=LHR&depart=2027-01-20&return=2027-01-27&adults=1&cabin=economy
 * Server-side proxy to SkyFaresHub. The website ID never leaves the server.
 */
export async function GET(request: NextRequest) {
  if (!rateLimit(clientIp(request.headers), 15)) {
    return NextResponse.json(
      { error: 'RATE_LIMITED', message: 'Too many searches. Please wait a minute.' },
      { status: 429 },
    );
  }

  const parsed = parseSearchParams(request.nextUrl.searchParams);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'INVALID_PARAMS',
        issues: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
      },
      { status: 400 },
    );
  }

  try {
    const { searchId, offers, fetchedAt } = await runSearch(parsed.data);
    return NextResponse.json(
      {
        searchId,
        fetchedAt,
        search: parsed.data,
        // The supplier ignores cabin class; results are economy fares (verified 2026-12-01).
        cabinSupported: false,
        offers,
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (err) {
    const code = err instanceof FlightApiError ? err.code : 'UPSTREAM';
    console.error('[api/search]', code, err instanceof Error ? err.message : err);
    const status = code === 'RATE_LIMITED' ? 429 : code === 'TIMEOUT' ? 504 : 502;
    return NextResponse.json(
      { error: code, message: 'Flight search is unavailable right now.' },
      { status },
    );
  }
}
