import 'server-only';
import {
  AIRLINES,
  AIRPORTS,
  CITIES,
  CONTINENTS,
  COUNTRIES,
  DEAL_CATEGORIES,
  DESTINATION_CITIES,
  ORIGIN_CITIES,
  ROUTES,
  urls,
} from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { PAGE_SLUGS } from '@/lib/content/schema';
import { resolveImage } from '@/lib/images.server';

/**
 * Every indexable URL, grouped by sitemap. Single source for /sitemap.xml, the per-type
 * sitemaps, /llms.txt and QA scripts. Search, booking, API and design-system URLs are
 * never listed (they are noindex).
 */
export interface SiteUrl {
  path: string;
  lastmod?: string;
}

export const SITEMAP_TYPES = [
  'pages',
  'flights',
  'airports',
  'destinations',
  'airlines',
  'deals',
  'guides',
] as const;
export type SitemapType = (typeof SITEMAP_TYPES)[number];

const newest = (dates: (string | undefined)[]) => dates.filter(Boolean).sort().at(-1);

export function siteUrls(type: SitemapType): SiteUrl[] {
  switch (type) {
    case 'pages':
      return [
        { path: '/', lastmod: newest(content.guides().map((g) => g.updated)) },
        ...PAGE_SLUGS.filter((s) => content.page(s)).map((s) => ({
          path: `/${s}/`,
          lastmod: content.page(s)!.updated,
        })),
      ];
    case 'flights': {
      const routeDates = ROUTES.map((r) => content.route(r.slug)?.updated);
      return [
        { path: urls.flights(), lastmod: newest(routeDates) },
        ...ROUTES.filter((r) => content.route(r.slug)).map((r) => ({
          path: urls.route(r.slug),
          lastmod: content.route(r.slug)!.updated,
        })),
        ...ORIGIN_CITIES.map((c) => ({
          path: urls.fromCity(c.slug),
          lastmod: newest(
            ROUTES.filter((r) => r.from === c.slug).map((r) => content.route(r.slug)?.updated),
          ),
        })),
        ...DESTINATION_CITIES.map((c) => ({
          path: urls.toCity(c.slug),
          lastmod: newest(
            ROUTES.filter((r) => r.to === c.slug).map((r) => content.route(r.slug)?.updated),
          ),
        })),
      ];
    }
    case 'airports':
      return [
        {
          path: urls.airports(),
          lastmod: newest(AIRPORTS.map((a) => content.airport(a.iata)?.updated)),
        },
        ...AIRPORTS.filter((a) => content.airport(a.iata)).map((a) => ({
          path: urls.airport(a.slug),
          lastmod: content.airport(a.iata)!.updated,
        })),
      ];
    case 'destinations':
      return [
        {
          path: urls.destinations(),
          lastmod: newest(CITIES.map((c) => content.city(c.slug)?.updated)),
        },
        ...CONTINENTS.filter((c) => content.continent(c.slug)).map((c) => ({
          path: urls.continent(c.slug),
          lastmod: content.continent(c.slug)!.updated,
        })),
        ...COUNTRIES.filter((c) => content.country(c.slug)).map((c) => ({
          path: urls.country(c.slug),
          lastmod: content.country(c.slug)!.updated,
        })),
        ...CITIES.filter((c) => content.city(c.slug)).map((c) => ({
          path: urls.city(c.slug),
          lastmod: content.city(c.slug)!.updated,
        })),
      ];
    case 'airlines':
      return [
        {
          path: urls.airlines(),
          lastmod: newest(AIRLINES.map((a) => content.airline(a.slug)?.updated)),
        },
        ...AIRLINES.filter((a) => content.airline(a.slug)).map((a) => ({
          path: urls.airline(a.slug),
          lastmod: content.airline(a.slug)!.updated,
        })),
      ];
    case 'deals': {
      const deals = content.deals().filter((d) => d.status === 'active');
      return [
        { path: urls.deals(), lastmod: newest(deals.map((d) => d.updated)) },
        ...DEAL_CATEGORIES.filter((c) => content.dealCategory(c.slug)).map((c) => ({
          path: urls.dealCategory(c.slug),
          lastmod: content.dealCategory(c.slug)!.updated,
        })),
        ...deals.map((d) => ({ path: urls.deal(d.category, d.slug), lastmod: d.updated })),
      ];
    }
    case 'guides':
      return [
        { path: urls.guides(), lastmod: newest(content.guides().map((g) => g.updated)) },
        ...content.guides().map((g) => ({ path: urls.guide(g.slug), lastmod: g.updated })),
      ];
  }
}

export function allSiteUrls(): SiteUrl[] {
  return SITEMAP_TYPES.flatMap((t) => siteUrls(t));
}

/** Supplied photos per page path, for <image:image> entries in the sitemaps. */
export function pageImages(): Map<string, { src: string; alt: string }[]> {
  const out = new Map<string, { src: string; alt: string }[]>();
  const add = (path: string, img: ReturnType<typeof resolveImage>) => {
    if (img) out.set(path, [...(out.get(path) ?? []), { src: img.src, alt: img.alt }]);
  };
  for (const c of CITIES) add(urls.city(c.slug), resolveImage(content.city(c.slug)?.image));
  for (const a of AIRPORTS) add(urls.airport(a.slug), resolveImage(content.airport(a.iata)?.image));
  for (const g of content.guides()) add(urls.guide(g.slug), resolveImage(g.image));
  return out;
}
