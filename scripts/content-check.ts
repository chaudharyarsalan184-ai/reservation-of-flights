/**
 * Validates all content: schemas, catalog coverage, cross-references and internal links.
 *   npm run content:check            (exits 1 on errors; warnings for missing pages)
 *   npm run content:check -- --strict (missing pages are errors too, use before launch)
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { AIRLINE_NAMES } from '../content/airline-index.ts';
import {
  AIRLINES,
  AIRPORTS,
  CITIES,
  CONTINENTS,
  COUNTRIES,
  DEAL_CATEGORIES,
  ROUTES,
  urls,
} from '../src/lib/catalog.ts';
import {
  CONTENT_TYPES,
  PAGE_SLUGS,
  authorsSchema,
  type ContentType,
} from '../src/lib/content/schema.ts';

const strict = process.argv.includes('--strict');
const root = new URL('../content/', import.meta.url);
const errors: string[] = [];
const warnings: string[] = [];
let todoCount = 0;

const data = new Map<string, Record<string, unknown>>();

for (const type of Object.keys(CONTENT_TYPES) as ContentType[]) {
  const dir = new URL(`${type}/`, root);
  if (!existsSync(dir)) continue;
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const key = file.slice(0, -5);
    let json: unknown;
    try {
      json = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
    } catch (e) {
      errors.push(`${type}/${file}: invalid JSON (${(e as Error).message})`);
      continue;
    }
    const parsed = CONTENT_TYPES[type].safeParse(json);
    if (!parsed.success) {
      for (const i of parsed.error.issues)
        errors.push(`${type}/${file}: ${i.path.join('.')} ${i.message}`);
      continue;
    }
    const value = parsed.data as Record<string, unknown>;
    const slugField = type === 'airports' ? String(value.iata).toLowerCase() : String(value.slug);
    if (slugField !== key) errors.push(`${type}/${file}: file name must match slug "${slugField}"`);
    todoCount += (value.todo as string[]).length;
    data.set(`${type}/${key}`, value);
  }
}

const has = (type: string, key: string) => data.has(`${type}/${key}`);
const need = (type: string, key: string, label: string) => {
  if (!has(type, key)) (strict ? errors : warnings).push(`missing ${type}/${key}.json (${label})`);
};

for (const r of ROUTES) need('routes', r.slug, 'route page');
for (const a of AIRPORTS) need('airports', a.iata.toLowerCase(), 'airport page');
for (const c of CITIES) need('cities', c.slug, 'city page');
for (const c of COUNTRIES) need('countries', c.slug, 'country page');
for (const c of CONTINENTS) need('continents', c.slug, 'continent page');
for (const a of AIRLINES) need('airlines', a.slug, 'airline page');
for (const d of DEAL_CATEGORIES) need('deal-categories', d.slug, 'deal category page');
for (const p of PAGE_SLUGS) need('pages', p, 'company page');

// Cross-references
const knownAirline = (code: string) => code in AIRLINE_NAMES;
for (const [id, v] of data) {
  const [type] = id.split('/');
  if (type === 'routes') {
    const nonstop = v.nonstop as { airlines: string[] };
    for (const code of nonstop.airlines)
      if (!knownAirline(code))
        errors.push(`${id}: unknown airline ${code} (add to content/airline-index.ts)`);
    if (!ROUTES.some((r) => r.slug === v.slug))
      errors.push(`${id}: not in content/catalog.ts ROUTES`);
  }
  if (type === 'airports') {
    for (const code of v.airlines as string[])
      if (!knownAirline(code)) errors.push(`${id}: unknown airline ${code}`);
  }
  if (type === 'airlines') {
    const facts = v.facts as { iata: string; hubs: string[] };
    const entry = AIRLINES.find((a) => a.slug === v.slug);
    if (!entry) errors.push(`${id}: not in catalog AIRLINES`);
    else if (entry.iata !== facts.iata)
      errors.push(`${id}: IATA ${facts.iata} != catalog ${entry.iata}`);
  }
  if (type === 'deals') {
    if (!DEAL_CATEGORIES.some((c) => c.slug === v.category))
      errors.push(`${id}: unknown category ${v.category}`);
    if (!ROUTES.some((r) => r.slug === v.route)) errors.push(`${id}: unknown route ${v.route}`);
  }
  if (type === 'guides') {
    const rel = v.related as { routes: string[]; cities: string[] };
    for (const r of rel.routes)
      if (!ROUTES.some((x) => x.slug === r)) errors.push(`${id}: related route ${r} unknown`);
    for (const c of rel.cities)
      if (!CITIES.some((x) => x.slug === c)) errors.push(`${id}: related city ${c} unknown`);
  }
}

// Authors
const authorsFile = new URL('authors.json', root);
const authors = existsSync(authorsFile)
  ? authorsSchema.parse(JSON.parse(readFileSync(authorsFile, 'utf8')))
  : {};
for (const [id, v] of data) {
  if (id.startsWith('guides/') && !(String(v.author) in authors))
    errors.push(`${id}: author "${v.author}" not in content/authors.json`);
}

// Internal links inside markdown must point at pages the site publishes.
const known = new Set<string>([
  '/',
  urls.flights(),
  urls.airlines(),
  urls.airports(),
  urls.destinations(),
  urls.deals(),
  urls.guides(),
  urls.about(),
  urls.contact(),
  urls.faq(),
  urls.editorialPolicy(),
  urls.privacy(),
  urls.terms(),
  urls.refund(),
  urls.cookies(),
  ...ROUTES.map((r) => urls.route(r.slug)),
  ...[...new Set(ROUTES.map((r) => r.from))].map((c) => urls.fromCity(c)),
  ...[...new Set(ROUTES.map((r) => r.to))].map((c) => urls.toCity(c)),
  ...AIRLINES.map((a) => urls.airline(a.slug)),
  ...AIRPORTS.map((a) => urls.airport(a.slug)),
  ...CONTINENTS.map((c) => urls.continent(c.slug)),
  ...COUNTRIES.map((c) => urls.country(c.slug)),
  ...CITIES.map((c) => urls.city(c.slug)),
  ...DEAL_CATEGORIES.map((d) => urls.dealCategory(d.slug)),
  ...[...data.entries()]
    .filter(([k]) => k.startsWith('guides/'))
    .map(([, v]) => urls.guide(String(v.slug))),
  ...[...data.entries()]
    .filter(([k]) => k.startsWith('deals/'))
    .map(([, v]) => urls.deal(String(v.category), String(v.slug))),
]);
for (const [id, v] of data) {
  const text = JSON.stringify(v);
  for (const m of text.matchAll(/\]\((\/[^)\s"]*)\)/g)) {
    const href = m[1]!.split('#')[0]!;
    if (!known.has(href)) errors.push(`${id}: internal link ${m[1]} is not a published page`);
  }
}

for (const w of warnings) console.log(`warn  ${w}`);
for (const e of errors) console.log(`ERROR ${e}`);
console.log(
  `\n${data.size} content files, ${errors.length} errors, ${warnings.length} warnings, ${todoCount} TODO-VERIFY notes`,
);
process.exit(errors.length ? 1 : 0);
