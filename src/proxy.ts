import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import manifest from './generated/route-manifest.json';

/** Permanently removed URLs (scripts/build-manifest.ts): 410 tells search engines to drop them fast. */
const GONE = new Set<string>(manifest.gone);

/**
 * Every page path the site serves (scripts/build-manifest.ts). With Cache Components, an unknown
 * dynamic param streams the route's static shell before notFound() runs, so the page would answer
 * 200 (a "soft 404"). Rejecting unknown paths here returns a real 404 status before rendering.
 */
const KNOWN = new Set<string>(manifest.known);
/** Paths with runtime-only segments (booking session ids, Phase 5) bypass the manifest. */
const isDynamicAllowed = (path: string) => path.startsWith('/booking/');

function goneResponse() {
  const html = `<!doctype html><html lang="en-US"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>This page has been removed | Reservation of Flights</title><style>body{font-family:system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1.25rem;color:#0b1b33;line-height:1.6}a{color:#0f55e0;font-weight:600}</style></head><body><p style="color:#536177;font-weight:600">410 Gone</p><h1>This page has been removed</h1><p>The deal or page you were looking for is no longer available.</p><p><a href="/deals/">See today's flight deals</a> · <a href="/flights/">Browse flight routes</a> · <a href="/">Search flights</a></p></body></html>`;
  return new NextResponse(html, {
    status: 410,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

/**
 * URL canonicalisation. Every non-canonical URL reaches its final form in ONE 301:
 *   1. http -> https and apex -> www (production host only)
 *   2. legacy URLs from the old Vite site -> new URLs
 *   3. uppercase paths -> lowercase
 *   4. missing trailing slash -> trailing slash (files such as /robots.txt excepted)
 */

const CANONICAL_HOST = 'www.reservationofflights.com';
const APEX_HOST = 'reservationofflights.com';

/** Old-site paths (lowercase, no trailing slash) -> new canonical paths. */
const LEGACY_PATHS: Record<string, string> = {
  '/about': '/about-us/',
  '/contact': '/contact-us/',
  '/blog': '/travel-guides/',
  '/booking': '/search/',
  // Old destination pages. Target pages are created in Phase 3 seed content.
  '/destination/london': '/destinations/europe/united-kingdom/london/',
  '/destination/paris': '/destinations/europe/france/paris/',
  '/destination/tokyo': '/destinations/asia/japan/tokyo/',
  '/destination/cancun': '/destinations/north-america/mexico/cancun/',
  '/destination/san-juan': '/destinations/north-america/puerto-rico/san-juan/',
  '/destination': '/destinations/',
};

/** Old /flights?from=..&departureDate=.. search links -> /search/ with the new parameter names. */
function legacySearchTarget(params: URLSearchParams): string | null {
  const from = params.get('from');
  const to = params.get('to');
  if (!from || !to) return null;
  const out = new URLSearchParams();
  const ret = params.get('returnDate');
  const isRound = params.get('tripType') !== 'one-way' && !!ret;
  out.set('trip', isRound ? 'round' : 'oneway');
  out.set('from', from.toUpperCase());
  out.set('to', to.toUpperCase());
  const depart = params.get('departureDate');
  if (depart) out.set('depart', depart);
  if (isRound && ret) out.set('return', ret);
  out.set('adults', params.get('passengers') || '1');
  out.set('cabin', 'economy');
  return `/search/?${out.toString()}`;
}

const FILE_LIKE = /\/[^/]+\.[a-z0-9]{2,5}$/i;

export function proxy(request: NextRequest) {
  const url = request.nextUrl;
  const originalPath = url.pathname;
  const host = (request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? '')
    .split(':')[0]!
    .toLowerCase();
  const proto = request.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', '');

  const isProductionHost = host === CANONICAL_HOST || host === APEX_HOST;
  let changed = false;
  let target = new URL(url.toString());

  if (isProductionHost && (host !== CANONICAL_HOST || proto !== 'https')) {
    target.host = CANONICAL_HOST;
    target.protocol = 'https:';
    target.port = '';
    changed = true;
  }

  let path = originalPath.replace(/\/{2,}/g, '/');
  const lower = path.toLowerCase();
  const bare = lower.replace(/\/+$/, '') || '/';

  // Legacy search links: /flights?from=JFK&to=LHR&departureDate=...
  if (bare === '/flights' && url.searchParams.has('departureDate')) {
    const legacy = legacySearchTarget(url.searchParams);
    if (legacy) {
      target = new URL(legacy, target.origin);
      return NextResponse.redirect(target, 301);
    }
  }

  const legacyPath = LEGACY_PATHS[bare];
  if (legacyPath) {
    target.pathname = legacyPath;
    target.search = '';
    return NextResponse.redirect(target, 301);
  }

  // Booking session ids may be case-sensitive; never lowercase them.
  if (!lower.startsWith('/booking/') && path !== lower) {
    path = lower;
  }
  if (!path.endsWith('/') && !FILE_LIKE.test(path)) {
    path = `${path}/`;
  }
  if (path !== originalPath) {
    target.pathname = path;
    changed = true;
  }

  if (changed) return NextResponse.redirect(target, 301);
  if (GONE.has(path)) return goneResponse();
  // Only page paths are checked; files (share images, feeds) are served by their own routes.
  if (!FILE_LIKE.test(path) && !KNOWN.has(path) && !isDynamicAllowed(path)) {
    // Two segments so no dynamic route (e.g. /[page]/) matches: the prerendered 404 page is served.
    return NextResponse.rewrite(new URL('/__not-found__/__/', request.url), { status: 404 });
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    // Everything except Next internals, API routes and static files served from /public.
    '/((?!_next/|api/|images/|fonts/|favicon|icon|apple-icon|opengraph-image|robots.txt|sitemap|llms.txt|manifest).*)',
  ],
};
