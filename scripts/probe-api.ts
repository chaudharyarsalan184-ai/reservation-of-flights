/**
 * Re-checks what the SkyFaresHub API supports. Read-only: never calls the booking endpoint.
 * Run: SKYFARES_WEBSITE_ID=... npm run probe:api   (reads .env.local automatically via --env-file if passed)
 */
const base = (process.env.SKYFARES_API_URL || 'https://api.skyfareshub.com').replace(/\/+$/, '');
const websiteId = process.env.SKYFARES_WEBSITE_ID;
if (!websiteId) {
  console.error('Set SKYFARES_WEBSITE_ID (e.g. node --env-file=.env.local scripts/probe-api.ts)');
  process.exit(1);
}
const headers = { 'Content-Type': 'application/json', 'x-website-id': websiteId };
const depart = new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10);

async function call(label: string, path: string, init: RequestInit = {}) {
  const t = Date.now();
  try {
    const res = await fetch(`${base}/${path}`, {
      ...init,
      headers,
      signal: AbortSignal.timeout(90_000),
    });
    const body = (await res.json().catch(() => null)) as {
      data?: unknown[];
      message?: string;
    } | null;
    const n = Array.isArray(body?.data) ? `${body!.data!.length} items` : (body?.message ?? '');
    console.log(
      `${String(res.status).padEnd(4)} ${label.padEnd(34)} ${((Date.now() - t) / 1000).toFixed(1)}s  ${n}`,
    );
    return body;
  } catch (e) {
    console.log(`ERR  ${label.padEnd(34)} ${(e as Error).message}`);
    return null;
  }
}

const search = (extra: Record<string, unknown>) =>
  JSON.stringify({
    departure: depart,
    locationDeparture: 'JFK',
    locationArrival: 'LHR',
    adults: '1',
    websiteId,
    ...extra,
  });

await call('GET  /citySearch?keyword=london', 'citySearch?keyword=london');
const one = await call('POST /date one-way', 'date', { method: 'POST', body: search({}) });
await call('POST /date + child + infant', 'date', {
  method: 'POST',
  body: search({ children: '1', infants: '1' }),
});
const biz = await call('POST /date travelClass=BUSINESS', 'date', {
  method: 'POST',
  body: search({ travelClass: 'BUSINESS' }),
});
const cabins = new Set(
  (
    (biz?.data ?? []) as {
      _travelBindData?: { OutBound?: { Sector?: { CabinName?: string }[] } };
    }[]
  ).flatMap((o) => o._travelBindData?.OutBound?.Sector?.map((s) => s.CabinName) ?? []),
);
console.log(`     cabins returned for BUSINESS request: ${[...cabins].join(', ') || 'n/a'}`);
const first = (one?.data ?? [])[0];
if (first)
  await call('POST /flightprice (raw offer)', 'flightprice', {
    method: 'POST',
    body: JSON.stringify(first),
  });

export {};
