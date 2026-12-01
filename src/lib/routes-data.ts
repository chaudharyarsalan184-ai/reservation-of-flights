import type { City, Route } from '../../content/catalog.ts';
import { AIRLINES, DESTINATION_CITIES, ORIGIN_CITIES, ROUTES, getCity } from './catalog.ts';

/** /flights/<slug>/ serves three page types from one dynamic segment. */
export type FlightsPage =
  | { kind: 'route'; route: Route; from: City; to: City }
  | { kind: 'from'; city: City; routes: Route[] }
  | { kind: 'to'; city: City; routes: Route[] };

export function resolveFlightsSlug(slug: string): FlightsPage | null {
  const route = ROUTES.find((r) => r.slug === slug);
  if (route) {
    const from = getCity(route.from);
    const to = getCity(route.to);
    return from && to ? { kind: 'route', route, from, to } : null;
  }
  const fromMatch = slug.match(/^from-(.+)$/);
  if (fromMatch) {
    const city = ORIGIN_CITIES.find((c) => c.slug === fromMatch[1]);
    return city ? { kind: 'from', city, routes: ROUTES.filter((r) => r.from === city.slug) } : null;
  }
  const toMatch = slug.match(/^to-(.+)$/);
  if (toMatch) {
    const city = DESTINATION_CITIES.find((c) => c.slug === toMatch[1]);
    return city ? { kind: 'to', city, routes: ROUTES.filter((r) => r.to === city.slug) } : null;
  }
  return null;
}

export function allFlightsSlugs(): string[] {
  return [
    ...ROUTES.map((r) => r.slug),
    ...ORIGIN_CITIES.map((c) => `from-${c.slug}`),
    ...DESTINATION_CITIES.map((c) => `to-${c.slug}`),
  ];
}

/** Reverse route first, then same origin, then same destination (hub <-> spoke linking). */
export function relatedRoutes(route: Route, limit = 9): Route[] {
  const reverse = ROUTES.filter((r) => r.from === route.to && r.to === route.from);
  const sameFrom = ROUTES.filter((r) => r.from === route.from && r.slug !== route.slug);
  const sameTo = ROUTES.filter((r) => r.to === route.to && r.slug !== route.slug);
  return [...new Set([...reverse, ...sameTo, ...sameFrom])].slice(0, limit);
}

/** Routes touching a city (as origin or destination). */
export function routesForCity(citySlug: string): Route[] {
  return ROUTES.filter((r) => r.from === citySlug || r.to === citySlug);
}

/** Routes touching an airport. */
export function routesForAirport(iata: string): Route[] {
  return ROUTES.filter((r) => r.fromIata === iata || r.toIata === iata);
}

export function airlineByIata(code: string) {
  return AIRLINES.find((a) => a.iata === code) ?? null;
}
