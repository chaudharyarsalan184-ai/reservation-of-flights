/**
 * Writes src/generated/route-manifest.json, read by the proxy:
 *   known: every page path the site serves (so unknown paths get a real 404 status
 *          instead of a streamed "soft 404"; see Cache Components notes in src/proxy.ts)
 *   gone:  permanently removed paths -> 410 (content/gone.json + deals with status "removed")
 * Runs automatically before `dev` and `build` (npm pre-scripts).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import {
  AIRLINES,
  AIRPORTS,
  CITIES,
  CONTINENTS,
  COUNTRIES,
  DEAL_CATEGORIES,
  DESTINATION_CITIES,
  ORIGIN_CITIES,
  ROUTES,
  urls,
} from '../src/lib/catalog.ts';
import { PAGE_SLUGS } from '../src/lib/content/schema.ts';

const root = new URL('../', import.meta.url);
const readJson = <T>(rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8')) as T;
const has = (type: string, key: string) => existsSync(new URL(`content/${type}/${key}.json`, root));
const list = <T>(type: string) =>
  readdirSync(new URL(`content/${type}/`, root))
    .filter((f) => f.endsWith('.json'))
    .map((f) => readJson<T>(`content/${type}/${f}`));

type Deal = { slug: string; category: string; status?: string };
const deals = list<Deal>('deals');
const guides = list<{ slug: string }>('guides');

const known = new Set<string>([
  '/',
  urls.search(),
  '/design-system/',
  urls.flights(),
  urls.airports(),
  urls.airlines(),
  urls.destinations(),
  urls.deals(),
  urls.guides(),
  ...PAGE_SLUGS.filter((s) => has('pages', s)).map((s) => `/${s}/`),
  ...ROUTES.filter((r) => has('routes', r.slug)).map((r) => urls.route(r.slug)),
  ...ORIGIN_CITIES.map((c) => urls.fromCity(c.slug)),
  ...DESTINATION_CITIES.map((c) => urls.toCity(c.slug)),
  ...AIRPORTS.filter((a) => has('airports', a.iata.toLowerCase())).map((a) => urls.airport(a.slug)),
  ...AIRLINES.filter((a) => has('airlines', a.slug)).map((a) => urls.airline(a.slug)),
  ...CONTINENTS.filter((c) => has('continents', c.slug)).map((c) => urls.continent(c.slug)),
  ...COUNTRIES.filter((c) => has('countries', c.slug)).map((c) => urls.country(c.slug)),
  ...CITIES.filter((c) => has('cities', c.slug)).map((c) => urls.city(c.slug)),
  ...DEAL_CATEGORIES.filter((c) => has('deal-categories', c.slug)).map((c) =>
    urls.dealCategory(c.slug),
  ),
  ...deals.filter((d) => d.status !== 'removed').map((d) => urls.deal(d.category, d.slug)),
  ...guides.map((g) => urls.guide(g.slug)),
]);

const manual = readJson<{ paths: string[] }>('content/gone.json').paths;
const gone = [
  ...new Set([
    ...manual,
    ...deals.filter((d) => d.status === 'removed').map((d) => urls.deal(d.category, d.slug)),
  ]),
].sort();
for (const p of gone) {
  if (!p.startsWith('/') || !p.endsWith('/'))
    throw new Error(`gone path must start and end with "/": ${p}`);
  if (known.has(p)) throw new Error(`${p} is both live and gone; remove it from content/gone.json`);
}

mkdirSync(new URL('src/generated/', root), { recursive: true });
writeFileSync(
  new URL('src/generated/route-manifest.json', root),
  JSON.stringify({ known: [...known].sort(), gone }, null, 2) + '\n',
);
console.log(`route-manifest.json: ${known.size} known paths, ${gone.length} gone`);
