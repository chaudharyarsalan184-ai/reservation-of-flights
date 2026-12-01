import 'server-only';
import { z } from 'zod';

/**
 * Server-only environment. Importing this file from a Client Component fails the
 * build (via `server-only`), so the API URL and website ID can never ship to the browser.
 */
const schema = z.object({
  SKYFARES_API_URL: z.url().default('https://api.skyfareshub.com'),
  SKYFARES_WEBSITE_ID: z.string().min(1).optional(),
  ALLOW_INDEXING: z.enum(['true', 'false']).default('false'),
  NEWSLETTER_WEBHOOK_URL: z.url().optional(),
  CONTACT_WEBHOOK_URL: z.url().optional(),
  BOOKING_MODE: z.enum(['dry-run', 'live']).default('dry-run'),
});

const parsed = schema.parse({
  SKYFARES_API_URL: process.env.SKYFARES_API_URL || undefined,
  SKYFARES_WEBSITE_ID: process.env.SKYFARES_WEBSITE_ID || undefined,
  ALLOW_INDEXING: process.env.ALLOW_INDEXING || undefined,
  NEWSLETTER_WEBHOOK_URL: process.env.NEWSLETTER_WEBHOOK_URL || undefined,
  CONTACT_WEBHOOK_URL: process.env.CONTACT_WEBHOOK_URL || undefined,
  BOOKING_MODE: process.env.BOOKING_MODE || undefined,
});

export const serverEnv = {
  apiUrl: parsed.SKYFARES_API_URL.replace(/\/+$/, ''),
  websiteId: parsed.SKYFARES_WEBSITE_ID,
  allowIndexing: parsed.ALLOW_INDEXING === 'true',
  newsletterWebhookUrl: parsed.NEWSLETTER_WEBHOOK_URL,
  contactWebhookUrl: parsed.CONTACT_WEBHOOK_URL,
  /** dry-run: validate and log booking requests without sending them to the CRM. */
  bookingLive: parsed.BOOKING_MODE === 'live',
};
