import { AIRPORT_INDEX } from '@content/airport-index';
import type { LocationSuggestion } from '@/lib/api/types';

/**
 * Local airport search over the 180-airport index. Client-safe and instant, so the
 * autocomplete works even though the API /citySearch endpoint is currently down.
 * Ranking: exact IATA > city prefix > airport-name prefix > country prefix > substring.
 */
const normalise = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

const indexed = AIRPORT_INDEX.map((a) => ({
  entry: a,
  iata: a.iata.toLowerCase(),
  city: normalise(a.city),
  name: normalise(a.name),
  country: normalise(a.country),
}));

export function searchAirports(query: string, limit = 8): LocationSuggestion[] {
  const q = normalise(query);
  if (q.length < 2) return [];
  const scored: { score: number; entry: (typeof AIRPORT_INDEX)[number] }[] = [];
  for (const a of indexed) {
    let score = 0;
    if (a.iata === q) score = 100;
    else if (a.city.startsWith(q)) score = 80;
    else if (a.name.startsWith(q)) score = 70;
    else if (a.iata.startsWith(q)) score = 65;
    else if (a.city.includes(` ${q}`) || a.name.includes(` ${q}`)) score = 55;
    else if (a.country.startsWith(q)) score = 40;
    else if (a.city.includes(q) || a.name.includes(q)) score = 30;
    if (score) scored.push({ score, entry: a.entry });
  }
  return scored
    .sort((x, y) => y.score - x.score || x.entry.city.localeCompare(y.entry.city))
    .slice(0, limit)
    .map(({ entry }) => ({
      iata: entry.iata,
      name: entry.name,
      city: entry.city,
      country: entry.country,
      kind: 'airport' as const,
    }));
}

export function findAirport(iata: string) {
  const code = iata.toUpperCase();
  return AIRPORT_INDEX.find((a) => a.iata === code) ?? null;
}
