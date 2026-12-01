import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { serverEnv } from '@/lib/env.server';
import { clientIp, rateLimit } from '@/lib/rate-limit.server';

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().max(254),
  phone: z.string().max(30).optional().default(''),
  reference: z.string().max(40).optional().default(''),
  topic: z
    .enum(['general', 'booking-request', 'manage-booking', 'premium-quote', 'other'])
    .default('general'),
  message: z.string().trim().min(10).max(5000),
  company: z.string().max(0).optional().or(z.literal('')), // honeypot
});

/**
 * Contact form. Forwards to CONTACT_WEBHOOK_URL (CRM, help desk or email automation).
 * TODO-OWNER: choose where messages go; until then the form says so instead of losing messages.
 */
export async function POST(request: NextRequest) {
  if (!rateLimit(`contact:${clientIp(request.headers)}`, 5)) {
    return NextResponse.json(
      { message: 'Too many messages. Please try again later.' },
      { status: 429 },
    );
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { message: 'Please check the highlighted fields and try again.' },
      { status: 400 },
    );
  }
  if (!serverEnv.contactWebhookUrl) {
    return NextResponse.json(
      {
        message:
          'Our contact form is not connected yet. Please reach us by phone or email instead.',
      },
      { status: 503 },
    );
  }
  const { company: _honeypot, ...message } = parsed.data;
  void _honeypot;
  try {
    const res = await fetch(serverEnv.contactWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...message,
        source: 'website-contact-form',
        receivedAt: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`webhook ${res.status}`);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[api/contact]', (err as Error).message);
    return NextResponse.json(
      { message: 'We could not send your message right now. Please try again.' },
      { status: 502 },
    );
  }
}
