# Launch checklist

Work through this in order. Items marked **blocker** must be done before the domain points at the new site.

## A. Before launch

- [ ] **Blocker:** all items in sections 1–3 of [`TODO.md`](TODO.md) done (company details, legal review,
      live test booking).
- [ ] **Blocker:** `npm run qa` passes (types, lint, tests, content, contrast, image names).
- [ ] `npm run content:check -- --strict` shows 0 errors, and the TODO-VERIFY count is as low as you can get it.
- [ ] Deploy to a staging URL with `ALLOW_INDEXING=false` and check, against staging:
  - [ ] `npm run qa:links -- https://staging-url`: 0 problems (also checks that unknown URLs return 404).
  - [ ] `npm run qa:seo -- https://staging-url`: 0 errors. The script expects canonicals on the
        production domain, which is correct.
  - [ ] `npm run qa:e2e -- https://staging-url` with `BOOKING_MODE=dry-run`: all steps pass.
  - [ ] A real search, and a booking request with `BOOKING_MODE=live` once the test booking is approved.
- [ ] Rich Results Test (https://search.google.com/test/rich-results) on one route, airport, city, airline,
      deal and guide page, plus the FAQ page.
- [ ] Schema validator (https://validator.schema.org/) on the same pages.
- [ ] PageSpeed Insights (https://pagespeed.web.dev/) on home, a route page and a city page (mobile).
- [ ] Check the site on a real iPhone (Safari) and Android phone, and in Chrome, Firefox, Safari and Edge on desktop.

## B. Launch day

- [ ] In Dokploy, make sure the build argument `ALLOW_INDEXING` is not `false` (the Dockerfile default is `true`) and set runtime `BOOKING_MODE=live`; rebuild and deploy.
- [ ] Mount the `/app/.data` volume (keeps fare snapshots across deploys).
- [ ] Point `www.reservationofflights.com` **and** `reservationofflights.com` at the app with HTTPS.
- [ ] Verify the redirects (each should be a single 301):
  - [ ] `http://reservationofflights.com/` → `https://www.reservationofflights.com/`
  - [ ] `https://www.reservationofflights.com/about` → `/about-us/`
  - [ ] `/contact` → `/contact-us/`, `/blog` → `/travel-guides/`, `/booking` → `/search/`
  - [ ] `/destination/london`, `/destination/paris`, `/destination/tokyo`, `/destination/cancun`,
        `/destination/san-juan` → their new destination pages
  - [ ] `/flights?from=JFK&to=LHR&departureDate=…&passengers=1&tripType=one-way` → `/search/?…`
  - [ ] `/Flights/New-York-To-London` → `/flights/new-york-to-london/` (lowercase + slash)
- [ ] `https://www.reservationofflights.com/robots.txt` allows crawling and lists the sitemap
      (if it says `Disallow: /`, the build was made with `ALLOW_INDEXING=false`).
- [ ] View source of a few pages: `<meta name="robots" content="index, follow">`.
- [ ] Open `/sitemap.xml`, `/llms.txt` and a share image (e.g. `/og/home.jpg`).
- [ ] After about 30 minutes, check that route pages and deals show "Prices last checked on" (the daily fare
      sampling has run).

## C. Search engines (first day)

- [ ] **Google Search Console**: add a Domain property for `reservationofflights.com` (DNS verification).
- [ ] Submit `https://www.reservationofflights.com/sitemap.xml`.
- [ ] Use URL Inspection → Request indexing for the home page, `/flights/`, `/destinations/` and `/deals/`.
- [ ] **Bing Webmaster Tools**: import from Search Console or add the site and submit the sitemap (Bing also
      feeds ChatGPT search and Copilot).
- [ ] Optional: set up IndexNow for faster Bing/Yandex updates.

## D. First weeks

- [ ] Search Console → Pages: fix anything under "Not indexed" that should be indexed.
- [ ] Search Console → Enhancements: Breadcrumbs and FAQ show no errors.
- [ ] Watch the old URLs in Search Console being replaced by the new ones (redirects).
- [ ] Core Web Vitals report (needs real-user traffic; appears after a few weeks).
- [ ] Monitor booking requests arriving in the CRM, and the server logs for `[booking]`, `[fares]` and
      `[api/search]` errors.
- [ ] Re-check entry rules monthly (they change often) and update "Last updated" dates when you do.
