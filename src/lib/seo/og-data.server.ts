import 'server-only';
import {
  AIRLINES,
  AIRPORTS,
  CITIES,
  DEAL_CATEGORIES,
  getContinent,
  getCountry,
  inSentence,
} from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { resolveFlightsSlug } from '@/lib/routes-data';
import { SITE } from '@/lib/site';

export interface OgData {
  eyebrow: string;
  title: string;
  subtitle: string;
}

const HUBS: Record<string, OgData> = {
  home: {
    eyebrow: 'Flights · Deals · Travel guides',
    title: 'Cheap flights, booked with a real travel agent',
    subtitle: SITE.url.replace('https://', ''),
  },
  flights: {
    eyebrow: 'Flights',
    title: 'Cheap flights on popular routes',
    subtitle: 'Flight times, airlines and fares checked daily',
  },
  airports: {
    eyebrow: 'Airport guides',
    title: 'Terminals, transport and tips',
    subtitle: 'Guides to major US and international airports',
  },
  destinations: {
    eyebrow: 'Destinations',
    title: 'City and country travel guides',
    subtitle: 'Best time to visit, weather and how to get there',
  },
  airlines: {
    eyebrow: 'Airline guides',
    title: 'Baggage, cabins and routes',
    subtitle: 'Compare major airlines before you book',
  },
  deals: {
    eyebrow: 'Flight deals',
    title: 'Fares checked against live prices',
    subtitle: 'Updated daily, linked to live search',
  },
  'travel-guides': {
    eyebrow: 'Travel guides',
    title: 'Practical advice for US travelers',
    subtitle: 'Booking tips, documents and airports',
  },
};

/** Text for the share image of a page path (segments without the .jpg extension). */
export function ogDataFor(segments: string[]): OgData | null {
  const [first, second, third, fourth] = segments;
  if (!first) return null;
  if (segments.length === 1 && HUBS[first]) return HUBS[first]!;

  if (first === 'flights' && second) {
    const page = resolveFlightsSlug(second);
    if (!page) return null;
    if (page.kind === 'route') {
      return {
        eyebrow: `${page.route.fromIata} → ${page.route.toIata}`,
        title: `Flights from ${page.from.name} to ${page.to.name}`,
        subtitle: 'Flight time, airlines, fares and tips',
      };
    }
    return {
      eyebrow: 'Flights',
      title: `Cheap flights ${page.kind === 'from' ? 'from' : 'to'} ${page.city.name}`,
      subtitle: `${page.routes.length} popular route${page.routes.length > 1 ? 's' : ''}`,
    };
  }
  if (first === 'airports' && second) {
    const a = AIRPORTS.find((x) => x.slug === second);
    return a
      ? {
          eyebrow: `Airport guide · ${a.iata}`,
          title: a.name,
          subtitle: 'Terminals, transport, lounges and tips',
        }
      : null;
  }
  if (first === 'airlines' && second) {
    const a = AIRLINES.find((x) => x.slug === second);
    return a
      ? {
          eyebrow: `Airline guide · ${a.iata}`,
          title: a.name,
          subtitle: 'Baggage, cabins and nonstop routes',
        }
      : null;
  }
  if (first === 'destinations' && second) {
    const continent = getContinent(second);
    if (!continent) return null;
    if (fourth) {
      const city = CITIES.find((c) => c.slug === fourth);
      const country = city ? getCountry(city.country) : null;
      return city && country
        ? {
            eyebrow: country.name,
            title: `${city.name} travel guide`,
            subtitle: 'Best time to visit, weather and things to do',
          }
        : null;
    }
    if (third) {
      const country = getCountry(third);
      return country
        ? {
            eyebrow: continent.name,
            title: `${country.name} travel guide`,
            subtitle: `Entry rules, cities and flights to ${inSentence(country.name)}`,
          }
        : null;
    }
    return {
      eyebrow: 'Destinations',
      title: `${continent.name} travel guide`,
      subtitle: 'Countries, cities and flights',
    };
  }
  if (first === 'deals' && second) {
    const cat = DEAL_CATEGORIES.find((c) => c.slug === second);
    if (!cat) return null;
    if (third) {
      const d = content.deal(third);
      return d
        ? { eyebrow: cat.name, title: d.title, subtitle: 'Fare checked against live prices' }
        : null;
    }
    return { eyebrow: 'Flight deals', title: `${cat.name} deals`, subtitle: cat.short };
  }
  if (first === 'travel-guides' && second) {
    const g = content.guide(second);
    return g ? { eyebrow: 'Travel guide', title: g.title, subtitle: SITE.name } : null;
  }
  if (segments.length === 1) {
    const p = content.page(first);
    return p
      ? { eyebrow: SITE.name, title: p.title, subtitle: SITE.url.replace('https://', '') }
      : null;
  }
  return null;
}
