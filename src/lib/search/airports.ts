import { AIRPORT_INDEX } from '@content/airport-index';
import type { LocationSuggestion } from '@/lib/api/types';

/**
 * Airport search for the booking form.
 *
 * Two data sets:
 *   - the curated 182-airport index (content/airport-index.ts): bundled, instant, used as the
 *     first results and as the fallback while the full list is loading;
 *   - the worldwide list (src/generated/airports-all.json, ~4,000 airports with scheduled
 *     service, built by scripts/airports-dataset.ts): loaded on demand with loadAllAirports()
 *     the first time a traveller focuses an airport field, then cached for the session.
 *
 * Ranking: exact IATA > city prefix > airport-name prefix > IATA prefix > word prefix >
 * keyword (old names, nicknames) > country prefix > substring; bigger airports first on ties.
 */

/** [iata, name, city, country, size, keywords] */
export type AirportRow = [string, string, string, string, 'l' | 'm' | 's', string];

export interface Airport {
  iata: string;
  name: string;
  city: string;
  country: string;
}

const normalise = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

interface Indexed {
  entry: Airport;
  iata: string;
  city: string;
  name: string;
  country: string;
  keywords: string;
  weight: number;
}

const SIZE_WEIGHT = { l: 3, m: 1, s: 0 } as const;

function index(entry: Airport, size: 'l' | 'm' | 's', keywords = ''): Indexed {
  return {
    entry,
    iata: entry.iata.toLowerCase(),
    city: normalise(entry.city),
    name: normalise(entry.name),
    country: normalise(entry.country),
    keywords: normalise(keywords),
    weight: SIZE_WEIGHT[size],
  };
}

const curated: Indexed[] = AIRPORT_INDEX.map((a) => index(a, 'l'));
const curatedByIata = new Map(AIRPORT_INDEX.map((a) => [a.iata, a]));

function rank(list: Indexed[], query: string, limit: number): LocationSuggestion[] {
  const q = normalise(query);
  if (q.length < 2) return [];
  const scored: { score: number; entry: Airport }[] = [];
  for (const a of list) {
    let score = 0;
    if (a.iata === q) score = 100;
    else if (a.city === q) score = 90;
    else if (a.city.startsWith(q)) score = 80;
    else if (a.name.startsWith(q)) score = 70;
    else if (a.iata.startsWith(q)) score = 65;
    else if (a.city.includes(` ${q}`) || a.name.includes(` ${q}`)) score = 55;
    else if (a.keywords && (a.keywords.startsWith(q) || a.keywords.includes(` ${q}`))) score = 50;
    else if (a.country.startsWith(q)) score = 40;
    else if (a.city.includes(q) || a.name.includes(q)) score = 30;
    if (score) scored.push({ score: score + a.weight, entry: a.entry });
  }
  return scored
    .sort((x, y) => y.score - x.score || x.entry.city.localeCompare(y.entry.city))
    .slice(0, limit)
    .map(({ entry }) => ({ ...entry, kind: 'airport' as const }));
}

/** Instant search over the curated index (bundled with the page). */
export function searchAirports(query: string, limit = 8): LocationSuggestion[] {
  return rank(curated, query, limit);
}

export function findAirport(iata: string): Airport | null {
  return curatedByIata.get(iata.toUpperCase()) ?? null;
}

/* ------------------------------------------------------- Worldwide list */

export interface AirportSearch {
  search: (query: string, limit?: number) => LocationSuggestion[];
  find: (iata: string) => Airport | null;
}

export function buildAirportSearch(rows: readonly AirportRow[]): AirportSearch {
  const list = rows.map(([iata, name, city, country, size, keywords]) =>
    index({ iata, name, city, country }, size, keywords),
  );
  const byIata = new Map(list.map((a) => [a.entry.iata, a.entry]));
  return {
    search: (query, limit = 8) => rank(list, query, limit),
    find: (iata) => byIata.get(iata.toUpperCase()) ?? null,
  };
}

let all: Promise<AirportSearch> | null = null;

/** The worldwide list, loaded once per session (about 90 KB compressed). */
export function loadAllAirports(): Promise<AirportSearch> {
  all ??= import('@/generated/airports-all.json').then((m) =>
    buildAirportSearch(m.default as AirportRow[]),
  );
  return all;
}
