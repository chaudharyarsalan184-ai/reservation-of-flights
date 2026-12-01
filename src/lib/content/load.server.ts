import 'server-only';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CONTENT_TYPES,
  authorsSchema,
  type AirlineContent,
  type AirportContent,
  type CityContent,
  type ContentType,
  type ContinentContent,
  type CountryContent,
  type DealCategoryContent,
  type DealContent,
  type GuideContent,
  type PageContent,
  type RouteContent,
} from './schema';

/**
 * Reads content/<type>/<key>.json, validates it against its schema and memoises it.
 * Invalid content throws (fails the build) with the file path and the zod issues.
 */
const ROOT = join(process.cwd(), 'content');
const cache = new Map<string, unknown>();

function read<T>(type: ContentType, key: string): T | null {
  const id = `${type}/${key}`;
  if (cache.has(id)) return cache.get(id) as T | null;
  const file = join(ROOT, type, `${key}.json`);
  if (!existsSync(file)) {
    cache.set(id, null);
    return null;
  }
  const parsed = CONTENT_TYPES[type].safeParse(JSON.parse(readFileSync(file, 'utf8')));
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid content in content/${id}.json\n${issues}`);
  }
  cache.set(id, parsed.data);
  return parsed.data as T;
}

function keys(type: ContentType): string[] {
  const dir = join(ROOT, type);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5))
    .sort();
}

export const content = {
  route: (slug: string) => read<RouteContent>('routes', slug),
  airport: (iata: string) => read<AirportContent>('airports', iata.toLowerCase()),
  city: (slug: string) => read<CityContent>('cities', slug),
  country: (slug: string) => read<CountryContent>('countries', slug),
  continent: (slug: string) => read<ContinentContent>('continents', slug),
  airline: (slug: string) => read<AirlineContent>('airlines', slug),
  guide: (slug: string) => read<GuideContent>('guides', slug),
  dealCategory: (slug: string) => read<DealCategoryContent>('deal-categories', slug),
  deal: (slug: string) => read<DealContent>('deals', slug),
  page: (slug: string) => read<PageContent>('pages', slug),
  guides: () =>
    keys('guides')
      .map((k) => read<GuideContent>('guides', k)!)
      .sort((a, b) => b.published.localeCompare(a.published)),
  deals: () => keys('deals').map((k) => read<DealContent>('deals', k)!),
};

let authors: ReturnType<typeof authorsSchema.parse> | null = null;
export function getAuthor(id: string) {
  authors ??= authorsSchema.parse(JSON.parse(readFileSync(join(ROOT, 'authors.json'), 'utf8')));
  return authors[id] ?? null;
}
