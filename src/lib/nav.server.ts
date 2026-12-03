import 'server-only';
import { content } from './content/load.server';
import { resolveImage } from './images.server';
import type { IconName } from '@/components/ui/icon';
import {
  AIRLINES,
  AIRPORTS,
  CITIES,
  CONTINENTS,
  DEAL_CATEGORIES,
  ROUTES,
  airportCityName,
  getCountry,
  routeLabel,
  urls,
} from './catalog';
import type { AirportRegion } from '../../content/catalog';

/**
 * Navigation model for the header mega-menu, mobile drawer and footer.
 * Built on the server from the catalog and passed to the client menu as plain data.
 */

export interface NavLink {
  label: string;
  href: string;
  description?: string;
  /** Small trailing label, e.g. an IATA code */
  meta?: string;
  icon?: IconName;
}

export interface NavGroup {
  title: string;
  links: NavLink[];
}

export interface NavTile {
  label: string;
  href: string;
  meta: string;
  /** Real photo once supplied (npm run images); null shows a placeholder tile. */
  image: { src: string; alt: string; blurDataURL: string } | null;
}

export interface MegaMenu {
  id: 'flights' | 'airports' | 'destinations' | 'deals';
  label: string;
  hub: NavLink;
  groups: NavGroup[];
  tiles?: NavTile[];
  footerLinks?: NavLink[];
}

const REGION_LABELS: Record<AirportRegion, string> = {
  'north-america': 'United States',
  'latin-america': 'Mexico & Caribbean',
  europe: 'Europe',
  'middle-east': 'Middle East',
  asia: 'Asia',
};

const DEAL_ICONS: Record<(typeof DEAL_CATEGORIES)[number]['icon'], IconName> = {
  zap: 'zap',
  briefcase: 'briefcase',
  graduation: 'graduation',
  users: 'users',
  globe: 'globe',
  sun: 'sun',
};

const routeLinks = (slugs: string[]): NavLink[] =>
  slugs
    .map((s) => ROUTES.find((r) => r.slug === s))
    .filter((r) => r !== undefined)
    .map((r) => ({ label: routeLabel(r), href: urls.route(r.slug), meta: `${r.fromIata}–${r.toIata}` }));

export function getMegaMenus(): MegaMenu[] {
  const flights: MegaMenu = {
    id: 'flights',
    label: 'Flights',
    hub: { label: 'All flights', href: urls.flights(), description: 'Routes, fares and tips' },
    groups: [
      {
        title: 'Popular routes',
        links: ROUTES.slice(0, 8).map((r) => ({
          label: routeLabel(r),
          href: urls.route(r.slug),
          meta: `${r.fromIata}–${r.toIata}`,
        })),
      },
      {
        title: 'To Europe',
        links: routeLinks(['boston-to-london', 'miami-to-london', 'new-york-to-dublin', 'chicago-to-paris', 'san-francisco-to-london', 'washington-dc-to-london', 'new-york-to-madrid']),
      },
      {
        title: 'Asia, Latin America & US',
        links: routeLinks(['new-york-to-tokyo', 'san-francisco-to-delhi', 'los-angeles-to-seoul', 'miami-to-cancun', 'miami-to-sao-paulo', 'los-angeles-to-san-francisco', 'chicago-to-new-york']),
      },
      {
        title: 'By airline',
        links: AIRLINES.slice(0, 7).map((a) => ({
          label: a.name,
          href: urls.airline(a.slug),
          meta: a.iata,
        })),
      },
    ],
    footerLinks: [
      { label: 'All airlines', href: urls.airlines() },
      { label: 'All flight routes', href: urls.flights() },
    ],
  };

  const regions = [...new Set(AIRPORTS.map((a) => a.region))];
  const airports: MegaMenu = {
    id: 'airports',
    label: 'Airports',
    hub: {
      label: 'All airports',
      href: urls.airports(),
      description: 'Terminals, transport and tips',
    },
    groups: regions.map((region) => ({
      title: REGION_LABELS[region],
      links: AIRPORTS.filter((a) => a.region === region).map((a) => ({
        label: a.name.replace(/ Airport$/, ''),
        href: urls.airport(a.slug),
        meta: a.iata,
      })),
    })),
  };

  const destinations: MegaMenu = {
    id: 'destinations',
    label: 'Destinations',
    hub: {
      label: 'All destinations',
      href: urls.destinations(),
      description: 'Travel guides by place',
    },
    groups: [
      {
        title: 'By continent',
        links: CONTINENTS.map((c) => ({
          label: c.name,
          href: urls.continent(c.slug),
          icon: 'globe' as const,
        })),
      },
    ],
    tiles: CITIES.filter((c) => c.featured).map((c) => ({
      label: c.name,
      href: urls.city(c.slug),
      meta: getCountry(c.country)?.name ?? '',
      image: resolveImage(content.city(c.slug)?.image),
    })),
  };

  const deals: MegaMenu = {
    id: 'deals',
    label: 'Deals',
    hub: {
      label: 'All flight deals',
      href: urls.deals(),
      description: 'Fares checked against live prices',
    },
    groups: [
      {
        title: 'Deal categories',
        links: DEAL_CATEGORIES.map((d) => ({
          label: d.name,
          href: urls.dealCategory(d.slug),
          description: d.short,
          icon: DEAL_ICONS[d.icon],
        })),
      },
    ],
  };

  return [flights, airports, destinations, deals];
}

/** Plain top-level links shown after the mega-menus. */
export const TOP_LINKS: NavLink[] = [
  { label: 'Blog', href: urls.guides(), icon: 'book-open' },
];

export interface FooterColumn {
  title: string;
  links: NavLink[];
}

export function getFooterColumns(): FooterColumn[] {
  return [
    {
      title: 'Top routes',
      links: ROUTES.slice(0, 8).map((r) => ({
        label: `${routeLabel(r)} flights`,
        href: urls.route(r.slug),
      })),
    },
    {
      title: 'Airports',
      links: AIRPORTS.slice(0, 8).map((a) => ({
        label: `${airportCityName(a.iata)} (${a.iata})`,
        href: urls.airport(a.slug),
      })),
    },
    {
      title: 'Destinations',
      links: CITIES.filter((c) => c.featured).map((c) => ({
        label: c.name,
        href: urls.city(c.slug),
      })),
    },
    {
      title: 'Deals',
      links: [
        ...DEAL_CATEGORIES.map((d) => ({ label: d.name, href: urls.dealCategory(d.slug) })),
        { label: 'All flight deals', href: urls.deals() },
      ],
    },
    {
      title: 'Company',
      links: [
        { label: 'About us', href: urls.about() },
        { label: 'Contact us', href: urls.contact() },
        { label: 'FAQ', href: urls.faq() },
        { label: 'Blog', href: urls.guides() },
        { label: 'Editorial policy', href: urls.editorialPolicy() },
      ],
    },
  ];
}

export const LEGAL_LINKS: NavLink[] = [
  { label: 'Privacy policy', href: urls.privacy() },
  { label: 'Terms and conditions', href: urls.terms() },
  { label: 'Refund policy', href: urls.refund() },
  { label: 'Cookie policy', href: urls.cookies() },
];
