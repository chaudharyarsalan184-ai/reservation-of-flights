import {
  AIRLINES,
  AIRPORTS,
  CITIES,
  CONTINENTS,
  COUNTRIES,
  DEAL_CATEGORIES,
  ROUTES,
  type City,
  type ContinentSlug,
  type Route,
} from '../../content/catalog.ts';
import { AIRPORT_INDEX } from '../../content/airport-index.ts';

/**
 * Lookups over the site catalog plus the ONLY place URLs are built.
 * Every internal link goes through these helpers, so the trailing-slash
 * convention and URL hierarchy can't drift.
 */

const bySlug = <T extends { slug: string }>(list: readonly T[]) =>
  new Map(list.map((x) => [x.slug, x] as const));

const continentMap = bySlug(CONTINENTS);
const countryMap = bySlug(COUNTRIES);
const cityMap = bySlug(CITIES);
const airportByIata = new Map(AIRPORTS.map((a) => [a.iata, a] as const));

export const getContinent = (slug: string) => continentMap.get(slug as ContinentSlug) ?? null;
export const getCountry = (slug: string) => countryMap.get(slug) ?? null;
export const getCity = (slug: string) => cityMap.get(slug) ?? null;
export const getAirportByIata = (iata: string) => airportByIata.get(iata.toUpperCase()) ?? null;

export function cityName(slug: string): string {
  return getCity(slug)?.name ?? slug;
}

/** City an airport serves, even when that city has no destination page (e.g. Atlanta). */
export function airportCityName(iata: string): string {
  const a = getAirportByIata(iata);
  return (a && getCity(a.city)?.name) ?? AIRPORT_INDEX.find((x) => x.iata === iata)?.city ?? iata;
}

/** Unique origin cities of published routes, in catalog order. */
export const ORIGIN_CITIES: readonly City[] = [...new Set(ROUTES.map((r) => r.from))]
  .map((s) => getCity(s))
  .filter((c): c is City => c !== null);

/** Unique destination cities of published routes, in catalog order. */
export const DESTINATION_CITIES: readonly City[] = [...new Set(ROUTES.map((r) => r.to))]
  .map((s) => getCity(s))
  .filter((c): c is City => c !== null);

export function routeLabel(r: Route): string {
  return `${cityName(r.from)} to ${cityName(r.to)}`;
}

/* ------------------------------------------------------------------ URLs */

export const urls = {
  home: () => '/',
  flights: () => '/flights/',
  route: (slug: string) => `/flights/${slug}/`,
  fromCity: (city: string) => `/flights/from-${city}/`,
  toCity: (city: string) => `/flights/to-${city}/`,
  airlines: () => '/airlines/',
  airline: (slug: string) => `/airlines/${slug}/`,
  airports: () => '/airports/',
  airport: (slug: string) => `/airports/${slug}/`,
  destinations: () => '/destinations/',
  continent: (slug: string) => `/destinations/${slug}/`,
  country: (slug: string) => {
    const c = getCountry(slug);
    if (!c) throw new Error(`Unknown country: ${slug}`);
    return `/destinations/${c.continent}/${c.slug}/`;
  },
  city: (slug: string) => {
    const city = getCity(slug);
    const country = city && getCountry(city.country);
    if (!city || !country) throw new Error(`Unknown city: ${slug}`);
    return `/destinations/${country.continent}/${country.slug}/${city.slug}/`;
  },
  deals: () => '/deals/',
  dealCategory: (slug: string) => `/deals/${slug}/`,
  deal: (category: string, slug: string) => `/deals/${category}/${slug}/`,
  guides: () => '/travel-guides/',
  guide: (slug: string) => `/travel-guides/${slug}/`,
  about: () => '/about-us/',
  contact: () => '/contact-us/',
  faq: () => '/faq/',
  editorialPolicy: () => '/editorial-policy/',
  privacy: () => '/privacy-policy/',
  terms: () => '/terms-and-conditions/',
  refund: () => '/refund-policy/',
  cookies: () => '/cookie-policy/',
  search: () => '/search/',
} as const;

export { AIRLINES, AIRPORTS, CITIES, CONTINENTS, COUNTRIES, DEAL_CATEGORIES, ROUTES };

/** Country name for use mid-sentence: "the United Kingdom", "the United Arab Emirates", "France". */
export function inSentence(countryName: string): string {
  return /^(United |Netherlands|Philippines|Bahamas|Czech Republic|Dominican Republic)/.test(
    countryName,
  )
    ? `the ${countryName}`
    : countryName;
}
