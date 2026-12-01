import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { serverEnv } from '@/lib/env.server';
import { clientIp, rateLimit } from '@/lib/rate-limit.server';

const schema = z.object({
  email: z.email().max(254),
  company: z.string().max(0).optional().or(z.literal('')).nullable(), // honeypot must be empty
});

/**
 * Newsletter sign-up. Forwards to NEWSLETTER_WEBHOOK_URL (e.g. a Mailchimp/Brevo/Zapier hook).
 * TODO-OWNER: choose the email provider; until then sign-ups are refused honestly.
 */
export async function POST(request: NextRequest) {
  if (!rateLimit(`nl:${clientIp(request.headers)}`, 5)) {
    return NextResponse.json(
      { message: 'Too many attempts. Please try again later.' },
      { status: 429 },
    );
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (!serverEnv.newsletterWebhookUrl) {
    return NextResponse.json(
      { message: 'Newsletter sign-up opens soon. Please check back later.' },
      { status: 503 },
    );
  }
  try {
    const res = await fetch(serverEnv.newsletterWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: parsed.data.email, source: 'website-footer' }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`webhook ${res.status}`);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[api/newsletter]', (err as Error).message);
    return NextResponse.json(
      { message: 'We could not sign you up right now. Please try again.' },
      { status: 502 },
    );
  }
}
