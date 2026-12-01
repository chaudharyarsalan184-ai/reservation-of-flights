/**
 * Public, non-secret site settings. Safe to import anywhere (server or client).
 * Secrets live in src/lib/env.server.ts.
 */
export const SITE = {
  name: 'Reservation of Flights',
  shortName: 'ROF',
  url: 'https://www.reservationofflights.com',
  locale: 'en-US',
  language: 'en',
  currency: 'USD',
  country: 'US',
  tagline: 'Compare and book cheap flights worldwide',
  /** TODO-OWNER: support phone in E.164 (e.g. +18005551234) and display format. */
  phone: null as null | { e164: string; display: string },
  /** TODO-OWNER: support hours shown in the header, footer and contact page. */
  supportHours: null as null | string,
  /** TODO-OWNER: minutes within which an agent calls back after a booking request. */
  callbackWithinMinutes: 30,
  email: null as null | string,
} as const;

export function absoluteUrl(path = '/'): string {
  return new URL(path, SITE.url).toString();
}
