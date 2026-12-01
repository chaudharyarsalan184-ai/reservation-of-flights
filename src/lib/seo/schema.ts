import type {
  AboutPage,
  Airline,
  Airport,
  BlogPosting,
  BreadcrumbList,
  City,
  ContactPage,
  Continent,
  Country,
  FAQPage,
  HowTo,
  Offer,
  Organization,
  Place,
  Thing,
  TouristDestination,
  Trip,
  WebSite,
  WithContext,
} from 'schema-dts';
import type { FaqItem } from '@/lib/content/schema';
import { markdownToText } from '@/lib/markdown';
import { SITE, absoluteUrl } from '@/lib/site';

/**
 * Typed schema.org builders. Every page's JSON-LD is built here so names, IDs and URLs
 * stay consistent. Rules: only facts visible on the page; no ratings/reviews (none are real yet);
 * prices only from live samples.
 */

export const ORG_ID = `${SITE.url}/#organization`;
export const WEBSITE_ID = `${SITE.url}/#website`;
const orgRef = { '@id': ORG_ID } as const;

export function organization(): Organization {
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: SITE.name,
    url: SITE.url,
    logo: absoluteUrl('/brand/logo-512.png'),
    description: 'Online flight search with bookings confirmed by real travel agents.',
    areaServed: { '@type': 'Country', name: 'United States' },
    ...(SITE.phone
      ? {
          contactPoint: {
            '@type': 'ContactPoint',
            telephone: SITE.phone.e164,
            contactType: 'customer service',
            areaServed: 'US',
            availableLanguage: 'English',
          },
        }
      : {}),
    // TODO-OWNER: add official social profile URLs to sameAs.
  };
}

export function website(): WebSite {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: SITE.url,
    name: SITE.name,
    inLanguage: 'en-US',
    publisher: orgRef,
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${SITE.url}/search/?to={search_term_string}` },
      'query-input': 'required name=search_term_string',
    } as never,
  };
}

export function breadcrumbList(items: { label: string; href: string }[]): BreadcrumbList {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      item: absoluteUrl(c.href),
    })),
  };
}

export function faqPage(faqs: FaqItem[], url?: string): FAQPage {
  return {
    '@type': 'FAQPage',
    ...(url ? { url: absoluteUrl(url) } : {}),
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: markdownToText(f.a) },
    })),
  };
}

export function airportLd(a: {
  name: string;
  iata: string;
  icao?: string;
  url: string;
  description: string;
  address: string;
  website: string;
  geo?: { lat: number; lon: number };
}): Airport {
  return {
    '@type': 'Airport',
    '@id': `${absoluteUrl(a.url)}#airport`,
    name: a.name,
    iataCode: a.iata,
    ...(a.icao ? { icaoCode: a.icao } : {}),
    url: absoluteUrl(a.url),
    description: a.description,
    address: a.address,
    sameAs: [a.website],
    ...(a.geo
      ? { geo: { '@type': 'GeoCoordinates', latitude: a.geo.lat, longitude: a.geo.lon } }
      : {}),
  };
}

export function airlineLd(a: {
  name: string;
  iata: string;
  url: string;
  description: string;
  website: string;
}): Airline {
  return {
    '@type': 'Airline',
    '@id': `${absoluteUrl(a.url)}#airline`,
    name: a.name,
    iataCode: a.iata,
    url: absoluteUrl(a.url),
    description: a.description,
    sameAs: [a.website],
  };
}

export function destinationLd(d: {
  kind: 'City' | 'Country' | 'Continent';
  name: string;
  url: string;
  description: string;
  geo?: { lat: number; lon: number };
  containedIn?: string;
}): Thing {
  const place = {
    '@type': ['TouristDestination', d.kind],
    '@id': `${absoluteUrl(d.url)}#place`,
    name: d.name,
    url: absoluteUrl(d.url),
    description: d.description,
    ...(d.geo
      ? { geo: { '@type': 'GeoCoordinates', latitude: d.geo.lat, longitude: d.geo.lon } }
      : {}),
    ...(d.containedIn ? { containedInPlace: { '@type': 'Place', name: d.containedIn } } : {}),
  };
  return place as unknown as TouristDestination & (City | Country | Continent);
}

/** Route pages: a Trip between two airports (no prices: those are only in the live fare table). */
export function routeTripLd(r: {
  name: string;
  url: string;
  description: string;
  from: { name: string; iata: string };
  to: { name: string; iata: string };
}): Trip {
  const airport = (p: { name: string; iata: string }): Place =>
    ({ '@type': 'Airport', name: p.name, iataCode: p.iata }) as Place;
  return {
    '@type': 'Trip',
    name: r.name,
    url: absoluteUrl(r.url),
    description: r.description,
    itinerary: { '@type': 'ItemList', itemListElement: [airport(r.from), airport(r.to)] } as never,
  };
}

export function offerLd(o: {
  name: string;
  url: string;
  searchUrl: string;
  price: number;
  currency: string;
  validFrom: string;
  validThrough: string;
  from: { name: string; iata: string };
  to: { name: string; iata: string };
  depart: string;
  ret: string;
}): Offer {
  return {
    '@type': 'Offer',
    name: o.name,
    url: absoluteUrl(o.searchUrl),
    price: o.price.toFixed(2),
    priceCurrency: o.currency,
    validFrom: o.validFrom,
    validThrough: o.validThrough,
    availability: 'https://schema.org/InStock',
    seller: orgRef,
    itemOffered: {
      '@type': 'Trip',
      name: `${o.from.name} to ${o.to.name} round trip`,
      departureTime: o.depart,
      arrivalTime: o.ret,
      itinerary: {
        '@type': 'ItemList',
        itemListElement: [
          { '@type': 'Airport', name: o.from.name, iataCode: o.from.iata },
          { '@type': 'Airport', name: o.to.name, iataCode: o.to.iata },
        ],
      },
    } as never,
  };
}

export function articleLd(a: {
  title: string;
  description: string;
  url: string;
  published: string;
  updated: string;
  author: { name: string; confirmed: boolean };
  image?: string;
}): BlogPosting {
  return {
    '@type': 'BlogPosting',
    headline: a.title,
    description: a.description,
    url: absoluteUrl(a.url),
    mainEntityOfPage: absoluteUrl(a.url),
    datePublished: a.published,
    dateModified: a.updated,
    inLanguage: 'en-US',
    // Until a real, named author is confirmed the article is credited to the organization.
    author: a.author.confirmed ? { '@type': 'Person', name: a.author.name } : orgRef,
    publisher: orgRef,
    ...(a.image ? { image: absoluteUrl(a.image) } : {}),
  };
}

export function howToLd(h: { name: string; steps: { name: string; text: string }[] }): HowTo {
  return {
    '@type': 'HowTo',
    name: h.name,
    step: h.steps.map((s, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: s.name,
      text: s.text,
    })),
  };
}

export function contactPageLd(url: string, description: string): ContactPage {
  return { '@type': 'ContactPage', url: absoluteUrl(url), description, about: orgRef };
}

export function aboutPageLd(url: string, description: string): AboutPage {
  return { '@type': 'AboutPage', url: absoluteUrl(url), description, about: orgRef };
}

export function withContext<T extends Thing>(thing: T): WithContext<T> {
  return { '@context': 'https://schema.org', ...(thing as object) } as WithContext<T>;
}
