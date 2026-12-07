# Reservation of Flights

Server-rendered flight search and travel content site for **www.reservationofflights.com**, built for
search engines (SEO) and AI answer engines (AEO/GEO). Customers compare live fares, choose a flight and
send a booking request; a travel agent calls them to confirm and complete the booking. **No card data is
ever collected online.**

- Next.js 16 (App Router, Cache Components) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Radix UI
- Content: validated JSON files in `content/` (no CMS, no database)
- Flight data: SkyFaresHub API, called only from the server
- Deploy: Docker (Next.js standalone) on Dokploy

## Quick start

```bash
npm ci
cp .env.example .env.local      # then fill in SKYFARES_WEBSITE_ID
npm run dev                     # http://localhost:3210
```

Production build locally:

```bash
npm run build && npm start      # http://localhost:3210
```

Requires Node.js 20.9+ (Docker uses Node 22). Port 3210 is used because 3000/3100 were taken on the
development machine; change it in `package.json` if you like.

## Environment variables

All are **server-only**: none is ever sent to the browser (never prefix them with `NEXT_PUBLIC_`).

| Variable                 | When           | Purpose                                                                                                                 |
| ------------------------ | -------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `SKYFARES_API_URL`       | runtime        | Flight API base URL (default `https://api.skyfareshub.com`)                                                             |
| `SKYFARES_WEBSITE_ID`    | runtime        | Website ID from the CRM; required for search and booking                                                                |
| `BOOKING_MODE`           | runtime        | `dry-run` (default: validate and save requests to `.data/booking-dry-run/`, send nothing) or `live` (send to the CRM)   |
| `FARE_SAMPLING`          | runtime        | `on` (default) samples fares for every published route daily (3 date pairs each); `off` disables it                    |
| `FARE_STORE_PATH`        | runtime        | Where fare snapshots are stored (default `.data/fares.json`)                                                            |
| `CONTACT_WEBHOOK_URL`    | runtime        | Contact form messages are POSTed here as JSON                                                                           |
| `NEWSLETTER_WEBHOOK_URL` | runtime        | Newsletter sign-ups are POSTed here as JSON                                                                             |
| `ALLOW_INDEXING`         | **build time** | Docker default `true` (production). Set `false` for staging: every page becomes `noindex` and robots.txt blocks all crawlers |

## Scripts

| Command                           | What it does                                                                           |
| --------------------------------- | -------------------------------------------------------------------------------------- |
| `npm run dev` / `build` / `start` | Develop, build, serve (a pre-step writes the route manifest)                           |
| `npm run qa`                      | Type check, lint, unit tests, content check, contrast check, image-name check          |
| `npm run content:check`           | Validates all content files, cross-references and internal links                       |
| `npm run content:schemas`         | Regenerates the JSON Schemas that give editors autocomplete                            |
| `npm run images`                  | Converts photos in `images-src/` to optimised WebP (see below)                         |
| `npm run images:todo`             | Updates `docs/IMAGES.md` (which photos are still needed)                               |
| `npm run todo:report`             | Updates `docs/TODO-VERIFY.md` (facts and decisions still to check)                     |
| `npm run probe:api`               | Re-checks what the flight API supports (read-only)                                     |
| `npm run qa:links`                | Crawls the running site for broken links and soft 404s                                 |
| `npm run qa:seo`                  | Audits titles, descriptions, canonicals, Open Graph and JSON-LD on every sitemap URL   |
| `npm run qa:e2e`                  | Browser test: search → results → booking → confirmation (needs `BOOKING_MODE=dry-run`) |
| `npm run qa:screens -- /path/`    | Screenshots and overflow check at 9 widths (360–2560 px)                               |
| `npm run qa:lighthouse`           | Lighthouse mobile + desktop on key pages (median of 3)                                 |

The `qa:*` scripts run against a server on `http://localhost:3210`. In Git Bash on Windows, set
`MSYS_NO_PATHCONV=1` before passing paths like `/flights/` so they are not rewritten.

## Project structure

```
content/            Site catalog (catalog.ts) and one JSON file per page; schemas/ for editor autocomplete
docs/               CONTENT.md (how to add pages), IMAGES.md, TODO-VERIFY.md, TODO.md, LAUNCH-CHECKLIST.md
images-src/         Original photos (not committed); converted into public/images/
public/             Static files; public/images/ holds the optimised WebP photos
scripts/            Content, image, QA and API tools
src/app/            Routes (pages, API route handlers, sitemaps, robots, llms.txt, share images)
src/components/     UI building blocks, layout, content blocks, search, results, booking
src/lib/            Catalog and URLs, content loader, API client, fares, booking, SEO helpers
src/proxy.ts        301 canonicalisation, legacy redirects, 410 Gone, real 404s
```

## Adding content

Full guide: [`docs/CONTENT.md`](docs/CONTENT.md). In short:

- **Route** (e.g. Boston to Dublin): add both cities to `content/catalog.ts` if needed, add the airports'
  coordinates and time zones to `content/airport-geo.ts`, add the route to `ROUTES`, then create
  `content/routes/boston-to-dublin.json` (copy `new-york-to-london.json`).
- **Airport / city / country / airline**: add it to the matching list in `content/catalog.ts`, then create
  its JSON file in `content/airports|cities|countries|airlines/`.
- **Deal**: create `content/deals/<slug>.json` with a category, a tracked route and a sample date
  (`soon`, `mid`, `advance`). Prices always come from the daily fare samples; a deal without a fresh price
  is hidden automatically. To remove a deal, set `"status": "removed"` (it then answers 410 Gone).
- **Travel guide**: create `content/guides/<slug>.json`.
- **Removed pages**: list old URLs in `content/gone.json` to answer 410 Gone.

Then run `npm run content:check` (must show 0 errors) and rebuild. Menus, footer, hub pages, related
links, sitemaps and llms.txt pick up new pages automatically.

Accuracy rules: never type prices into content; distances and time differences are calculated; link
official sources for entry rules; put anything unverified in the file's `todo` list as `TODO-VERIFY: …`.

## Adding photos

Only use photos you own or have licensed. `docs/IMAGES.md` lists every photo slot with its path and alt text.

1. Save the original in `images-src/` at the listed path (e.g. `images-src/destinations/paris/eiffel-tower-paris.jpg`).
2. Put the photographer/license in the `credit` field of that page's content file.
3. Run `npm run images` (WebP, max 2400 px, metadata stripped, names validated), then `npm run images:todo`.
4. Rebuild. Until a photo exists, its page shows a branded placeholder.

## How it works

- **Rendering**: content pages are prerendered static HTML (full text, links and JSON-LD without
  JavaScript). Live parts (sampled prices, deals) stream in the same response.
- **Fares**: every published route is searched once a day for 3 dates each, one search at a time; pages
  show a price only if it was checked in the last 36 hours. Snapshots live in `.data/fares.json`.
- **Search**: `/search/` calls `/api/search/`, which calls the flight API from the server (website ID never
  leaves the server). Results are kept 20 minutes in memory so a booking uses the server's copy of the fare.
- **Airport autocomplete**: the bundled 182-airport index answers instantly; the worldwide list of about
  4,000 airports with scheduled service (`src/generated/airports-all.json`, ~100 KB compressed) loads the
  first time a field is focused. Rebuild it from the public-domain OurAirports CSVs with
  `node scripts/airports-dataset.ts <folder with airports.csv + countries.csv>`.
- **Booking**: `/booking/<id>/` collects passenger and contact details and sends a booking request in the
  CRM's existing format, without payment fields (the server refuses any card-like field). Payment is a
  pluggable step in `src/components/booking/payment-step.tsx`; add a tokenising provider (e.g. Stripe
  Payment Element) there when ready.
- **SEO**: per-page titles/descriptions, canonicals, Open Graph/Twitter with generated 1200×630 JPG share
  images (`/og/...`), JSON-LD for every template, sitemap index + per-type sitemaps (with images), robots.txt
  (AI crawlers allowed), `llms.txt`, one-hop 301 redirects (https, www, lowercase, trailing slash, old URLs),
  real 404s and 410s.

## Deploying on Dokploy

1. Create a Docker application from this repository (branch `rebuild/nextjs` until merged); the
   `Dockerfile` builds the standalone server.
2. **Build argument**: `ALLOW_INDEXING` defaults to `true` in the Dockerfile. Do not set it to `false` on production (that blocks all search engines and SEO tools); use `false` only for a staging app.
3. **Runtime variables**: `SKYFARES_API_URL`, `SKYFARES_WEBSITE_ID`, `BOOKING_MODE=live` (after the
   test booking is confirmed), `CONTACT_WEBHOOK_URL`, `NEWSLETTER_WEBHOOK_URL`.
4. **Volume**: mount a persistent volume at `/app/.data` so fare snapshots survive redeploys.
5. **Port**: the container listens on `3000`. Health check: `GET /`.
6. **Domains**: point both `reservationofflights.com` and `www.reservationofflights.com` at the app with
   HTTPS. The app itself redirects http → https and the bare domain → `www` (it reads `X-Forwarded-Proto`
   and `X-Forwarded-Host`, which Dokploy's Traefik sets).

The app keeps search results, booking sessions and fare snapshots in one container's memory/disk; run
a single instance (or move these stores to Redis before scaling out).

## Before launch

See [`docs/LAUNCH-CHECKLIST.md`](docs/LAUNCH-CHECKLIST.md), [`docs/TODO.md`](docs/TODO.md) and
[`docs/TODO-VERIFY.md`](docs/TODO-VERIFY.md).
