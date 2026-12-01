import {
  AIRLINES,
  AIRPORTS,
  CITIES,
  DEAL_CATEGORIES,
  ROUTES,
  getCountry,
  routeLabel,
  urls,
} from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { SITE, absoluteUrl } from '@/lib/site';

/** /llms.txt — a plain summary of the site and its key pages for AI answer engines (llmstxt.org). */
export function GET() {
  const link = (label: string, path: string, note?: string) =>
    `- [${label}](${absoluteUrl(path)})${note ? `: ${note}` : ''}`;
  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.name} (${SITE.url.replace('https://', '')}) is a US online travel agency. Travelers compare live airline fares on the website, choose a flight and send their details; a travel agent then calls to confirm the fare and complete the booking. No card details are collected on the website. Prices are in USD.`,
    '',
    'Facts on this site: route pages give typical nonstop flight times, the airlines flying nonstop, great-circle distances and time differences calculated from airport coordinates and official time zones, and round-trip economy fares sampled from live search each day (always shown with the date they were checked). Entry and visa notes link to official government sources. Every page shows a "Last updated" date.',
    '',
    '## Main sections',
    link(
      'Flights and routes',
      urls.flights(),
      'popular routes from New York, Los Angeles, Chicago and Miami',
    ),
    link(
      'Flight deals',
      urls.deals(),
      'lowest fares found in daily checks, each linked to live search',
    ),
    link(
      'Destinations',
      urls.destinations(),
      'city and country guides: best time to visit, weather, sights, costs',
    ),
    link('Airports', urls.airports(), 'terminals, airlines, transport to the city, lounges'),
    link('Airlines', urls.airlines(), 'alliances, hubs, cabins and baggage rules'),
    link('Travel guides', urls.guides(), 'booking tips, entry requirements, long-haul advice'),
    '',
    '## Flight routes',
    ...ROUTES.filter((r) => content.route(r.slug)).map((r) =>
      link(`${routeLabel(r)} (${r.fromIata}-${r.toIata})`, urls.route(r.slug)),
    ),
    '',
    '## Destination guides',
    ...CITIES.filter((c) => content.city(c.slug)).map((c) =>
      link(`${c.name}, ${getCountry(c.country)?.name ?? ''}`, urls.city(c.slug)),
    ),
    '',
    '## Airport guides',
    ...AIRPORTS.filter((a) => content.airport(a.iata)).map((a) =>
      link(`${a.name} (${a.iata})`, urls.airport(a.slug)),
    ),
    '',
    '## Airline guides',
    ...AIRLINES.filter((a) => content.airline(a.slug)).map((a) =>
      link(`${a.name} (${a.iata})`, urls.airline(a.slug)),
    ),
    '',
    '## Deal categories',
    ...DEAL_CATEGORIES.map((d) => link(d.name, urls.dealCategory(d.slug), d.short)),
    '',
    '## Travel guides',
    ...content.guides().map((g) => link(g.title, urls.guide(g.slug), g.description)),
    '',
    '## About and policies',
    link('About us', urls.about()),
    link('How we research and update content (editorial policy)', urls.editorialPolicy()),
    link('FAQ', urls.faq()),
    link('Contact', urls.contact()),
    link('Refund policy', urls.refund()),
    link('Privacy policy', urls.privacy()),
    '',
  ];
  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
