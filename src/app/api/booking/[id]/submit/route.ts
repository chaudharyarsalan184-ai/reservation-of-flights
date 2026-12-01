import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextResponse, type NextRequest } from 'next/server';
import { createBookingRequest } from '@/lib/api/skyfares.server';
import {
  bookingRequestSchema,
  passengerTypes,
  validatePassengerAge,
} from '@/lib/booking/passengers';
import { buildBookingPayload, normaliseContact } from '@/lib/booking/payload.server';
import { getSession, markSubmitted } from '@/lib/booking/session.server';
import { serverEnv } from '@/lib/env.server';
import { clientIp, rateLimit } from '@/lib/rate-limit.server';

/**
 * POST /api/booking/<id>/submit/ {passengers, contact, consent}
 * Validates everything server-side, then sends the booking REQUEST to the CRM
 * (BOOKING_MODE=live) or records it locally (dry-run). Never carries payment data.
 * Idempotent: a second submit returns the same reference.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!rateLimit(`submit:${clientIp(request.headers)}`, 10)) {
    return NextResponse.json(
      { message: 'Too many attempts. Please wait a minute.' },
      { status: 429 },
    );
  }
  const session = getSession(id);
  if (!session) {
    return NextResponse.json(
      { message: 'This booking has expired. Please search again.' },
      { status: 410 },
    );
  }
  if (session.status === 'submitted') {
    return NextResponse.json({ reference: session.reference, dryRun: session.dryRun });
  }

  const parsed = bookingRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: 'Please check the highlighted details.',
        issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      },
      { status: 400 },
    );
  }

  const types = passengerTypes(session.search);
  if (parsed.data.passengers.length !== types.length) {
    return NextResponse.json(
      { message: `Please enter details for all ${types.length} travelers.` },
      { status: 400 },
    );
  }
  const ageIssues = parsed.data.passengers
    .map((p, i) => ({
      i,
      message: validatePassengerAge(p, types[i]!, session.search.depart, session.search.return),
    }))
    .filter((x) => x.message);
  if (ageIssues.length) {
    return NextResponse.json(
      {
        message: 'Please check the dates of birth.',
        issues: ageIssues.map((x) => ({
          path: `passengers.${x.i}.dateOfBirth`,
          message: x.message,
        })),
      },
      { status: 400 },
    );
  }

  const contact = normaliseContact(parsed.data.contact);
  const payload = buildBookingPayload(
    session,
    parsed.data.passengers.map((p, i) => ({ ...p, type: types[i]! })),
    contact,
  );

  if (!serverEnv.bookingLive) {
    // Dry run: keep the exact payload for inspection (contains personal data: local only, .data is gitignored).
    const reference = `TEST-${id.slice(0, 6).toUpperCase()}`;
    try {
      const dir = join(process.cwd(), '.data', 'booking-dry-run');
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, `${reference}.json`), JSON.stringify(payload, null, 2));
    } catch {
      /* best effort */
    }
    console.info(
      `[booking] dry-run ${reference}: ${payload.passengers.length} traveler(s), ${session.offer.price.total} ${session.offer.price.currency}`,
    );
    markSubmitted(id, reference, true);
    return NextResponse.json({ reference, dryRun: true });
  }

  try {
    const res = await createBookingRequest(payload);
    const reference = String(res.referenceNo ?? res.pnr ?? '').trim();
    if (!reference) throw new Error('CRM response had no reference');
    markSubmitted(id, reference, false);
    return NextResponse.json({ reference, dryRun: false });
  } catch (err) {
    console.error('[booking] submit failed:', (err as Error).message);
    return NextResponse.json(
      {
        message:
          'We could not send your booking request. Please try again, or contact us and quote your flight details.',
      },
      { status: 502 },
    );
  }
}
