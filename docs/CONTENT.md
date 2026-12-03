# Adding and editing content

All pages are generated from two places:

- `content/catalog.ts` — the list of entities the site publishes (routes, airports, cities, countries,
  continents, airlines, deal categories) and their URL slugs.
- `content/<type>/<slug>.json` — the page content for each entity, validated against
  `src/lib/content/schema.ts`. Each JSON file starts with `"$schema"`, so VS Code autocompletes fields
  and underlines mistakes as you type.

After any change run:

```bash
npm run content:check   # schema, cross-references, internal links; must show 0 errors
npm run build           # pages are generated at build time
```

## Add a route (e.g. Boston to Dublin)

1. Make sure both cities exist in `CITIES` in `content/catalog.ts` (add them, plus their country, if not).
2. Add the airports' coordinates and time zone to `content/airport-geo.ts` (used to calculate distance
   and time difference).
3. Add the route to `ROUTES`: `route('boston', 'dublin', 'BOS', 'DUB')`. Every route is sampled daily
   (3 date pairs each, one search at a time); each route adds about 3 API searches per day.
4. Copy `content/routes/new-york-to-london.json` to `content/routes/boston-to-dublin.json` and rewrite it.
   The `summary` must be 40–60 words. Put anything you have not verified in `todo` as `TODO-VERIFY: …`.
5. `npm run content:check`, then build.

The flights hub, related routes, city and airport pages, menus and footer pick the route up automatically.
(The old "flights from/to <city>" hub pages were removed on 2026-12-03 and answer 410; link to route pages
or to `/flights/` instead.)

## Add an airport, city, country or airline

Add the entry to the matching list in `content/catalog.ts`, then create the JSON file:

| Type      | File                                     | Example to copy        |
| --------- | ---------------------------------------- | ---------------------- |
| Airport   | `content/airports/<iata-lowercase>.json` | `jfk.json`             |
| City      | `content/cities/<slug>.json`             | `london.json`          |
| Country   | `content/countries/<slug>.json`          | `united-kingdom.json`  |
| Continent | `content/continents/<slug>.json`         | `europe.json`          |
| Airline   | `content/airlines/<slug>.json`           | `british-airways.json` |

## Add a travel guide

Guides are not in the catalog: create `content/guides/<slug>.json` and it appears on `/travel-guides/`.
`author` must be a key in `content/authors.json`.

## Add or remove a deal

Create `content/deals/<slug>.json` with a `category`, a price-tracked `route` and which sampled date to use
(`soon` ≈ 2 weeks, `mid` ≈ 6 weeks, `advance` ≈ 3 months). The price always comes from the daily fare
sample; a deal without a fresh price (checked in the last 36 hours) is hidden automatically.
To remove a deal permanently, set `"status": "removed"` (the URL stops being published; from Phase 4
it answers 410 Gone so search engines drop it quickly).

## Accuracy rules

- Never type a price into content. Prices come only from the live search samples.
- Distances and time differences are calculated; don't type them either.
- Use official sources (government, airport, airline websites) for entry rules and link them.
- Unverified facts go in `todo` as `TODO-VERIFY: …` (never shown on the site). `npm run content:check`
  prints the total count; aim for zero before launch.

## Markdown in content fields

Supported: paragraphs (blank line between), `**bold**`, `[links](/flights/new-york-to-london/)` or
`[external](https://…)`, `- ` bullet lists, `1. ` numbered lists and `### ` sub-headings.
Internal links must point to published pages; `content:check` rejects anything else.
