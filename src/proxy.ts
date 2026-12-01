import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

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

  return changed ? NextResponse.redirect(target, 301) : NextResponse.next();
}

export const config = {
  matcher: [
    // Everything except Next internals, API routes and static files served from /public.
    '/((?!_next/|api/|images/|fonts/|favicon|icon|apple-icon|opengraph-image|robots.txt|sitemap|llms.txt|manifest).*)',
  ],
};
