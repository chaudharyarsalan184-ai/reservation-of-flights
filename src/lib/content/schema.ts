import { z } from 'zod';

/**
 * Content schemas: one JSON file per page in content/<type>/<slug>.json.
 * `npm run content:check` validates every file; `npm run content:schemas` regenerates the JSON
 * Schemas in content/schemas/ that give editors autocomplete and inline errors.
 *
 * Markdown fields support a small, safe subset: paragraphs, **bold**, [links](/path/ or https://),
 * "- " bullet lists, "1. " numbered lists and "### " sub-headings.
 *
 * Accuracy rule: anything not verified goes in `todo` as "TODO-VERIFY: ..." (never rendered),
 * and estimates are worded as estimates in the copy.
 */

const md = z
  .string()
  .min(1)
  .describe('Markdown (paragraphs, **bold**, [links](/x/), - lists, ### headings)');
const isoDate = z.iso.date().describe('YYYY-MM-DD');
const iata = z.string().regex(/^[A-Z0-9]{2,3}$/, 'IATA code (airline 2 chars, airport 3 chars)');

const wordCount = (s: string) => s.trim().split(/\s+/).length;

/** The 40–60 word direct answer that opens every page (AEO). */
const summary = z
  .string()
  .refine((s) => wordCount(s) >= 40 && wordCount(s) <= 60, {
    message: 'Summary must be 40–60 words (the direct answer that opens the page)',
  })
  .describe('40–60 word direct answer to the main question of the page');

const faq = z.object({
  q: z.string().min(10).endsWith('?'),
  a: md,
});

const source = z.object({ label: z.string().min(3), url: z.url() });

const section = z.object({
  heading: z.string().min(5).describe('Prefer question form, e.g. "How long is the flight?"'),
  body: md,
});

const meta = {
  $schema: z.string().optional(),
  updated: isoDate.describe('Last substantive update, shown as "Last updated"'),
  todo: z
    .array(z.string())
    .default([])
    .describe('Internal notes, never rendered. Use "TODO-VERIFY: ..."'),
};

const faqs = z.array(faq).min(4).max(10);

/**
 * Image slot. `src` is the final public path (WebP, descriptive name); the page shows a branded
 * placeholder until `npm run images` has produced that file from images-src/.
 * Only owned or properly licensed photos; put the license/photographer in `credit`.
 */
const imageSlot = z.object({
  src: z
    .string()
    .regex(
      /^\/images\/(destinations|airports|airlines|deals|guides|home)\/[a-z0-9/-]+\.webp$/,
      'Use /images/<section>/<folder>/<descriptive-name>.webp',
    ),
  alt: z.string().min(10).max(150).describe('Describe what the photo shows; no keyword stuffing'),
  credit: z.string().min(3).optional().describe('e.g. "Photo: Jane Doe, licensed via Unsplash"'),
});
const months = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/* ----------------------------------------------------------------- Route */

export const routeContentSchema = z.object({
  ...meta,
  slug: z.string(),
  summary,
  nonstop: z.object({
    available: z.boolean(),
    /** Airlines operating nonstop flights (IATA codes). Empty when no nonstop service. */
    airlines: z.array(iata),
    /** Typical scheduled block time in minutes, per direction. */
    typicalMinutes: z
      .object({ outbound: z.number().int().positive(), return: z.number().int().positive() })
      .optional(),
  }),
  /** Common connection airports when flying with one stop. */
  connectingVia: z.array(iata).default([]),
  cheapestMonths: z.array(z.enum(months)).max(4),
  bestTimeToBook: z.string().min(20),
  sections: z.array(section).min(2).max(6),
  tips: z.array(z.string().min(20)).min(3).max(8),
  entry: z.object({ summary: md, sources: z.array(source).min(1) }).optional(),
  faqs,
});

/* --------------------------------------------------------------- Airport */

export const airportContentSchema = z.object({
  ...meta,
  iata: z.string().length(3),
  /** Terminal or airport photo. */
  image: imageSlot.optional(),
  summary,
  overview: md,
  address: z.string().min(10),
  website: z.url(),
  terminals: z
    .array(
      z.object({
        name: z.string(),
        airlines: z.array(z.string()).default([]),
        notes: md.optional(),
      }),
    )
    .min(1),
  /** Major airlines serving the airport (IATA codes). */
  airlines: z.array(iata).min(3),
  /** Popular nonstop destinations (city names). */
  topDestinations: z.array(z.string()).min(4).max(16),
  transport: z
    .array(
      z.object({
        mode: z.string(),
        details: md,
        time: z.string().optional(),
        cost: z.string().optional(),
      }),
    )
    .min(2),
  facilities: z.array(z.string()).min(3),
  lounges: z
    .array(z.object({ name: z.string(), location: z.string(), access: z.string() }))
    .default([]),
  tips: z.array(z.string().min(20)).min(3).max(8),
  faqs,
  sources: z.array(source).min(1),
});

/* ------------------------------------------------------------------ City */

export const cityContentSchema = z.object({
  ...meta,
  slug: z.string(),
  summary,
  overview: md,
  /** Hero photo (city guides, destination cards, mega-menu). */
  image: imageSlot.optional(),
  bestTimeToVisit: md,
  climate: z.object({
    source: z.string().min(5).describe('Where the climate normals come from'),
    months: z
      .array(
        z.object({
          month: z.enum(months),
          highF: z.number(),
          lowF: z.number(),
          rainyDays: z.number().int().min(0).max(31).optional(),
        }),
      )
      .length(12),
  }),
  attractions: z
    .array(z.object({ name: z.string(), description: z.string().min(30) }))
    .min(5)
    .max(12),
  gettingAround: md,
  costs: z
    .array(z.object({ item: z.string(), cost: z.string() }))
    .min(4)
    .describe('Typical prices, labelled as estimates'),
  tips: z.array(z.string().min(20)).min(3).max(8),
  faqs,
});

/* --------------------------------------------------------------- Country */

export const countryContentSchema = z.object({
  ...meta,
  slug: z.string(),
  summary,
  overview: md,
  essentials: z.object({
    currency: z.string(),
    languages: z.string(),
    plugTypes: z.string(),
    timeZones: z.string(),
  }),
  entry: z.object({ summary: md, sources: z.array(source).min(1) }),
  sections: z.array(section).min(1).max(5),
  faqs,
});

/* ------------------------------------------------------------- Continent */

export const continentContentSchema = z.object({
  ...meta,
  slug: z.string(),
  summary,
  overview: md,
  sections: z.array(section).min(1).max(5),
  faqs,
});

/* --------------------------------------------------------------- Airline */

export const airlineContentSchema = z.object({
  ...meta,
  slug: z.string(),
  summary,
  overview: md,
  facts: z.object({
    iata: z.string().length(2),
    icao: z.string().length(3),
    alliance: z.string().describe('"Oneworld", "SkyTeam", "Star Alliance" or "None"'),
    hubs: z.array(z.string().length(3)).min(1),
    headquarters: z.string(),
    loyaltyProgram: z.string(),
    website: z.url(),
  }),
  cabins: z.array(z.object({ name: z.string(), description: z.string().min(30) })).min(1),
  baggage: z.object({ summary: md, source: z.url() }),
  sections: z.array(section).min(1).max(5),
  faqs,
});

/* ----------------------------------------------------------------- Guide */

export const guideContentSchema = z.object({
  ...meta,
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().min(20).max(70),
  description: z.string().min(70).max(160),
  published: isoDate,
  author: z.string().describe('Key in content/authors.json'),
  /** Cover photo (also the BlogPosting image). */
  image: imageSlot.optional(),
  topic: z.enum(['booking-tips', 'airports', 'destinations', 'travel-documents', 'money-saving']),
  summary,
  sections: z.array(section).min(3).max(12),
  howTo: z
    .object({
      name: z.string(),
      steps: z.array(z.object({ name: z.string(), text: z.string().min(20) })).min(3),
    })
    .optional()
    .describe('Only for genuinely step-by-step guides (HowTo schema)'),
  faqs: z.array(faq).max(8).default([]),
  sources: z.array(source).default([]),
  related: z
    .object({ routes: z.array(z.string()).default([]), cities: z.array(z.string()).default([]) })
    .default({ routes: [], cities: [] }),
});

/* ----------------------------------------------------------------- Deals */

export const dealCategoryContentSchema = z.object({
  ...meta,
  slug: z.string(),
  summary,
  intro: md,
  sections: z.array(section).min(1).max(4),
  faqs,
});

export const dealContentSchema = z.object({
  ...meta,
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  category: z.string(),
  route: z.string().describe('Route slug from content/catalog.ts'),
  /** Which of the route's three daily sampled departure dates this deal uses. */
  sample: z.enum(['soon', 'mid', 'advance']),
  title: z.string().min(15).max(70),
  blurb: z.string().min(60).max(300),
  /** "removed" deals answer 410 Gone (Phase 4); price-less deals are hidden automatically. */
  status: z.enum(['active', 'removed']).default('active'),
});

/* ------------------------------------------------- Company / legal pages */

export const PAGE_SLUGS = [
  'about-us',
  'contact-us',
  'faq',
  'editorial-policy',
  'privacy-policy',
  'terms-and-conditions',
  'refund-policy',
  'cookie-policy',
] as const;

export const pageContentSchema = z.object({
  ...meta,
  slug: z.enum(PAGE_SLUGS),
  /** Visible H1. */
  title: z.string().min(5).max(70),
  /** Meta title (≤60 chars incl. " | Reservation of Flights" if it fits). */
  metaTitle: z.string().min(10).max(60),
  /** Meta description, ≤155 chars, ends with a benefit or call to action. */
  description: z.string().min(70).max(155),
  summary,
  /**
   * true until the owner (and, for legal pages, a lawyer) has approved the text.
   * Draft pages show a visible "draft, pending review" notice.
   */
  draft: z.boolean(),
  sections: z.array(section).max(20).default([]),
  /** FAQ page: grouped questions (rendered as FAQPage structured data). */
  faqGroups: z.array(z.object({ title: z.string(), faqs: z.array(faq).min(2) })).default([]),
});

export const authorsSchema = z.record(
  z.string(),
  z.object({
    name: z.string(),
    role: z.string(),
    bio: z.string(),
    /** false until the owner confirms a real person; pages then credit the editorial team. */
    confirmed: z.boolean(),
  }),
);

export const CONTENT_TYPES = {
  routes: routeContentSchema,
  airports: airportContentSchema,
  cities: cityContentSchema,
  countries: countryContentSchema,
  continents: continentContentSchema,
  airlines: airlineContentSchema,
  guides: guideContentSchema,
  'deal-categories': dealCategoryContentSchema,
  deals: dealContentSchema,
  pages: pageContentSchema,
} as const;

export type ContentType = keyof typeof CONTENT_TYPES;
export type RouteContent = z.infer<typeof routeContentSchema>;
export type AirportContent = z.infer<typeof airportContentSchema>;
export type CityContent = z.infer<typeof cityContentSchema>;
export type CountryContent = z.infer<typeof countryContentSchema>;
export type ContinentContent = z.infer<typeof continentContentSchema>;
export type AirlineContent = z.infer<typeof airlineContentSchema>;
export type GuideContent = z.infer<typeof guideContentSchema>;
export type DealCategoryContent = z.infer<typeof dealCategoryContentSchema>;
export type DealContent = z.infer<typeof dealContentSchema>;
export type PageContent = z.infer<typeof pageContentSchema>;
export type FaqItem = z.infer<typeof faq>;
export type Section = z.infer<typeof section>;
export type SourceLink = z.infer<typeof source>;
export type ImageSlot = z.infer<typeof imageSlot>;
