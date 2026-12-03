import type { City, Route } from '../../content/catalog.ts';
import { AIRLINES, ROUTES, getCity } from './catalog.ts';

/** /flights/<slug>/ is a route page (the former "flights from/to <city>" hubs answer 410). */
export interface FlightsPage {
  route: Route;
  from: City;
  to: City;
}

export function resolveFlightsSlug(slug: string): FlightsPage | null {
  const route = ROUTES.find((r) => r.slug === slug);
  if (!route) return null;
  const from = getCity(route.from);
  const to = getCity(route.to);
  return from && to ? { route, from, to } : null;
}

export function allFlightsSlugs(): string[] {
  return ROUTES.map((r) => r.slug);
}

/** Reverse route first, then same destination, then same origin (hub <-> spoke linking). */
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
