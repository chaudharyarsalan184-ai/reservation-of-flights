# Owner TODO list

Everything the site needs from you before launch, grouped by area. Fact checks on individual pages
are listed separately in [`TODO-VERIFY.md`](TODO-VERIFY.md) (`npm run todo:report` refreshes it).

## 1. Company details (blocks launch)

- [ ] **Legal company name, registered address, state of incorporation.** Fill the `[COMPANY LEGAL NAME]`,
      `[REGISTERED ADDRESS]` and `[STATE OF INCORPORATION]` placeholders in `content/pages/*.json`.
- [ ] **Support phone, email and hours** (with time zone). Set `phone`, `email` and `supportHours` in
      `src/lib/site.ts`. This shows "Call us" in the header, adds the number to the footer, contact page and
      Organization structured data, and replaces `[SUPPORT PHONE]` etc. in the content.
- [ ] **Callback time.** Currently "within about 30 minutes during opening hours"
      (`callbackWithinMinutes` in `src/lib/site.ts`). Confirm or change.
- [ ] **Seller-of-travel registrations** (California, Florida, Washington, Hawaii) and any accreditation
      (ASTA, IATA/ARC numbers). Add them to the About page and footer only once you have the numbers.
- [ ] **Social profile URLs** for the Organization structured data (`src/lib/seo/schema.ts`).

## 2. Legal pages (blocks launch)

- [ ] Have a lawyer review the drafts of the privacy policy, terms, refund policy and cookie policy
      (`content/pages/`). Fill every bracketed placeholder (governing law, dispute resolution, retention
      periods, refund method and timeframe, service fee policy, payment methods).
- [ ] When approved, set `"draft": false` in each page file. This removes the "Draft, pending review" notice.
- [ ] About, contact, FAQ and editorial policy pages: review the wording and set `"draft": false`.
- [ ] Confirm three statements the drafts make: agents also quote premium economy and first class;
      un-ticketed booking requests can be changed or withdrawn at no cost; the editorial policy's
      wording about AI-assisted drafting reviewed by editors.

## 3. Booking and payments

- [ ] **Approve one live test booking** so the CRM's acceptance of the payload (without payment fields)
      and its reference number can be confirmed. Then set `BOOKING_MODE=live` in production.
- [ ] Confirm whether the CRM emails customers their booking reference (confirmation page wording).
- [ ] Confirm whether the ticketing system accepts an "X" (unspecified) gender marker; the form
      currently offers Female/Male.
- [ ] Decide the agency service fee (if any). It must be shown in the price breakdown before booking
      (`src/components/booking/itinerary-summary.tsx`).
- [ ] When ready to take payment online, choose the provider (Stripe planned). Use its hosted
      fields/tokenisation; the payment slot is `src/components/booking/payment-step.tsx`.
- [ ] Optional: ask SkyFaresHub about (a) cabin-class search (currently economy only), (b) the
      `/citySearch` and `/flightprice` endpoints, which return errors.

## 4. Forms and email

- [ ] **Contact form destination**: a webhook URL (help desk, CRM or email automation) for `CONTACT_WEBHOOK_URL`.
- [ ] **Newsletter provider** (Mailchimp, Brevo, etc.): a webhook URL for `NEWSLETTER_WEBHOOK_URL`.
- [ ] Add the provider to the privacy policy and cookie policy if it sets cookies or tracks opens.

## 5. Content

- [ ] **Photos**: 40 slots listed in [`IMAGES.md`](IMAGES.md) (20 city heroes, 15 airports, 5 guide covers).
      Only owned or licensed photos.
- [ ] **Fact checks**: work through [`TODO-VERIFY.md`](TODO-VERIFY.md), especially entry rules (UK ETA,
      EU EES/ETIAS, Brazil e-visa, India e-Visa), airport terminal assignments (JFK, ORD, DXB) and nonstop
      routes that may have changed (Air India from Chicago/New York, LATAM Miami–Rio).
- [ ] **Author**: if guides should be credited to a named person, add them to `content/authors.json` with
      `"confirmed": true` (until then guides are credited to the editorial team and the organization).
- [ ] Decide whether deal cards should have photos (not wired in yet).

## 6. Analytics (before adding any)

- [ ] Choose analytics (e.g. GA4 or a privacy-friendly alternative). Update the cookie and privacy
      policies first, and add consent handling if required.
