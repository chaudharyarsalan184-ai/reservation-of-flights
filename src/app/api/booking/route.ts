import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createSession } from '@/lib/booking/session.server';
import { clientIp, rateLimit } from '@/lib/rate-limit.server';

const body = z.object({ searchId: z.uuid(), offerId: z.string().min(1).max(64) });

/** POST /api/booking/ {searchId, offerId} -> {id}: start a booking for one offer from a server-side search. */
export async function POST(request: NextRequest) {
  if (!rateLimit(`book:${clientIp(request.headers)}`, 20)) {
    return NextResponse.json(
      { error: 'RATE_LIMITED', message: 'Too many attempts. Please wait a minute.' },
      { status: 429 },
    );
  }
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'INVALID' }, { status: 400 });
  const result = createSession(parsed.data.searchId, parsed.data.offerId);
  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.reason,
        message:
          result.reason === 'search-expired'
            ? 'These results have expired. Please search again to see current fares.'
            : 'That flight is no longer available. Please choose another one.',
      },
      { status: 410 },
    );
  }
  return NextResponse.json({ id: result.session.id }, { headers: { 'Cache-Control': 'no-store' } });
}
