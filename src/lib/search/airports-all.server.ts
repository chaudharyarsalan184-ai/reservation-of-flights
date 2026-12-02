import 'server-only';
import rows from '@/generated/airports-all.json';
import { airportCityName } from '@/lib/catalog';
import { buildAirportSearch, type AirportRow } from './airports';

/** Worldwide airport search for server code (route handlers, pages). */
export const WORLD_AIRPORTS = buildAirportSearch(rows as AirportRow[]);

/** City label for any searchable IATA code: catalog first, then the worldwide list. */
export function airportCityLabel(iata: string): string {
  const fromCatalog = airportCityName(iata);
  if (fromCatalog !== iata) return fromCatalog;
  return WORLD_AIRPORTS.find(iata)?.city ?? iata;
}
