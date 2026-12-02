import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { airlineName } from '@content/airline-index';
import { FaqList } from '@/components/content/blocks';
import { AIRPORT_INDEX } from '@content/airport-index';
import { DestinationMosaic } from '@/components/home/destination-mosaic';
import { HeroSky, PlaneGlyph } from '@/components/home/hero-sky';
import { TripStyles } from '@/components/home/trip-styles';
import { DealGrid, DealGridSkeleton, NoDealsMessage } from '@/components/fares/deal-cards';
import { FromPrice } from '@/components/fares/route-fares';
import { SearchWidget } from '@/components/search/search-widget';
import { ButtonLink } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import { Badge, Card, CardGrid, Section, SectionHeading } from '@/components/ui/primitives';
import { CITIES, ROUTES, routeLabel, urls } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import type { FaqItem } from '@/lib/content/schema';
import { TOPIC_LABELS } from '@/lib/content/topics';
import { formatDuration } from '@/lib/format';
import { SITE } from '@/lib/site';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Cheap Flights & Airline Tickets',
  description:
    'Compare cheap flights from hundreds of airlines, see fares checked daily on popular routes, and book with a real travel agent who confirms every detail.',
  path: '/',
});

const WHY: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'headset',
    title: 'A real person confirms your booking',
    body: 'Choose a flight online and a travel agent calls you to confirm the fare, seats and details before anything is booked.',
  },
  {
    icon: 'lock',
    title: 'No card details on this website',
    body: 'We never ask for payment details online. Your agent explains how to pay once the fare is confirmed.',
  },
  {
    icon: 'tag',
    title: 'Fares checked against live prices',
    body: 'Deals and route prices come from our live flight search and always show when they were last checked.',
  },
  {
    icon: 'book-open',
    title: 'Guides that answer real questions',
    body: 'Flight times, airports, entry rules and the best time to go, with links to official sources.',
  },
];

const FACTS: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'tag',
    title: `${ROUTES.filter((r) => r.priceTracked).length} routes`,
    body: 'Fares checked every day',
  },
  {
    icon: 'map-pin',
    title: `${Math.floor(AIRPORT_INDEX.length / 10) * 10}+ airports`,
    body: 'In our airport search',
  },
  { icon: 'headset', title: 'Real agents', body: 'Confirm every booking' },
  { icon: 'lock', title: 'No card details', body: 'Ever entered online' },
];

const STEPS: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'search',
    title: 'Search and compare',
    body: 'Enter your route and dates to see live fares from many airlines, then pick the flight that suits you.',
  },
  {
    icon: 'users',
    title: 'Send your details',
    body: 'Add passenger names and your phone number. No payment details are needed at this stage.',
  },
  {
    icon: 'phone',
    title: 'An agent calls you',
    body: `A travel agent calls${SITE.callbackWithinMinutes ? ` within about ${SITE.callbackWithinMinutes} minutes during opening hours` : ''} to confirm the fare and complete your booking.`,
  },
];

const HOME_FAQS: FaqItem[] = [
  {
    q: 'How does booking with Reservation of Flights work?',
    a: 'You search and choose a flight on our website, then send your passenger and contact details. A travel agent calls you to confirm the fare and seats and to complete the booking with you. We never take card details on this website.',
  },
  {
    q: 'Are the prices on your deals real?',
    a: 'Yes. Deal and route prices are the lowest fares our live flight search returned when we last checked, and each one shows the date it was checked. Fares change constantly, so every deal links to a live search for the same dates.',
  },
  {
    q: 'Can you book business or first class?',
    a: 'Yes, but our online search shows economy fares only. For business, premium economy or first class, [contact us](/contact-us/) and an agent will quote options for your route and dates.',
  },
  {
    q: 'Do I need a passport or visa for my trip?',
    a: 'It depends on where you are going. Our destination and route guides summarize entry rules for US citizens and link to official government sources. See our [passport and entry requirements checklist](/travel-guides/us-passport-and-entry-requirements-checklist/).',
  },
  {
    q: 'When is the best time to book a flight?',
    a: 'As a general guide, book international flights two to six months ahead and domestic flights one to three months ahead, earlier for summer and holidays. Read [when to book international flights](/travel-guides/best-time-to-book-international-flights/).',
  },
];

export default function HomePage() {
  const popular = ROUTES.slice(0, 8);
  const featured = CITIES.filter((c) => c.featured);
  const guides = content.guides().slice(0, 3);

  return (
    <>
      {/* Hero: animated sky; the whole search form fits on the first screen (phone and desktop). */}
      <section className="hero-sky relative isolate w-full overflow-hidden text-white">
        <HeroSky />
        <div className="container-page pt-5 pb-[clamp(3rem,2rem+5vw,7rem)] sm:pt-10 lg:pt-[clamp(2.5rem,1rem+3vw,4.5rem)]">
          <div className="max-w-[46rem]">
            <Badge tone="inverse" icon="headset" className="hidden sm:inline-flex">
              Real agents · No card details online
            </Badge>
            <h1 className="text-[clamp(1.75rem,1.1rem+2.9vw,3.75rem)] leading-[1.06] tracking-[-0.02em] text-white sm:mt-5">
              Cheap flights, booked with a{' '}
              <span className="bg-gradient-to-r from-sky-300 via-white to-coral-300 bg-clip-text text-transparent">
                real travel agent
              </span>
            </h1>
            <p className="mt-4 hidden max-w-2xl text-lead text-navy-100 sm:block">
              Compare live fares from hundreds of airlines. Pick your flight and an agent calls you
              to confirm the price and seats. No card details online.
            </p>
          </div>
          <SearchWidget
            layout="hero"
            className="mt-4 shadow-[0_30px_80px_-24px_rgb(6_15_31/0.75)] ring-1 ring-white/30 sm:mt-8 lg:mt-10"
          />
        </div>
      </section>

      {/* Key facts strip */}
      <div className="relative z-10 container-page -mt-6 sm:-mt-10">
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-card)] border border-border bg-border shadow-raised lg:grid-cols-4">
          {FACTS.map((f) => (
            <li
              key={f.title}
              className="flex flex-col items-start gap-2.5 bg-surface p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-link sm:size-11 sm:rounded-2xl">
                <Icon name={f.icon} size={20} />
              </span>
              <span className="min-w-0">
                <span className="block font-display text-base leading-tight font-extrabold sm:text-xl">
                  {f.title}
                </span>
                <span className="mt-0.5 block text-sm leading-snug text-fg-muted">{f.body}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <Section>
        <SectionHeading
          eyebrow="Popular routes"
          title="Where people are flying"
          description="Flight times, airlines and fares we checked recently on our most-searched routes."
          action={
            <ButtonLink href={urls.flights()} variant="secondary">
              All routes <Icon name="arrow-right" size={18} />
            </ButtonLink>
          }
        />
        <CardGrid preset="compact" scrollOnMobile>
          {popular.map((r) => {
            const rc = content.route(r.slug);
            return (
              <li key={r.slug}>
                <Card interactive className="relative flex h-full flex-col p-5">
                  <p className="font-mono text-sm font-bold text-link">
                    {r.fromIata} → {r.toIata}
                  </p>
                  <Link
                    href={urls.route(r.slug)}
                    className="mt-1 font-display text-lg font-bold after:absolute after:inset-0 hover:text-link"
                  >
                    {routeLabel(r)}
                  </Link>
                  <p className="mt-2 flex-1 text-sm text-fg-muted">
                    {rc?.nonstop.available && rc.nonstop.typicalMinutes
                      ? `Nonstop ~${formatDuration(rc.nonstop.typicalMinutes.outbound)} · ${rc.nonstop.airlines.slice(0, 2).map(airlineName).join(', ')}`
                      : 'Connecting flights'}
                  </p>
                  <Suspense fallback={null}>
                    <FromPrice route={r.slug} className="mt-3 block" />
                  </Suspense>
                </Card>
              </li>
            );
          })}
        </CardGrid>
      </Section>

      <Section tone="subtle" width="wide">
        <SectionHeading
          eyebrow="Flight deals"
          title="Today's lowest fares"
          description="Checked against live prices. Each deal opens a live search with the same dates."
          action={
            <ButtonLink href={urls.deals()} variant="secondary">
              All deals <Icon name="arrow-right" size={18} />
            </ButtonLink>
          }
        />
        <Suspense fallback={<DealGridSkeleton count={4} />}>
          <DealGrid
            limit={8}
            showCategory
            scrollOnMobile
            empty={<NoDealsMessage text="We're re-checking today's fares." />}
          />
        </Suspense>
      </Section>

      <Section width="wide">
        <SectionHeading
          eyebrow="Destinations"
          title="Top destinations"
          description="Best time to visit, weather, sights and how to get there."
          action={
            <ButtonLink href={urls.destinations()} variant="secondary">
              All destinations <Icon name="arrow-right" size={18} />
            </ButtonLink>
          }
        />
        <DestinationMosaic cities={featured} />
      </Section>

      <Section tone="subtle" width="wide">
        <SectionHeading
          eyebrow="Trip styles"
          title="Explore by the way you travel"
          description="Last-minute escapes, family vacations, business trips and more."
          action={
            <ButtonLink href={urls.deals()} variant="secondary">
              All deals <Icon name="arrow-right" size={18} />
            </ButtonLink>
          }
        />
        <TripStyles />
      </Section>

      <Section tone="band">
        <SectionHeading
          eyebrow="Why book with us"
          title="Online search, human service"
          className="[&_p]:text-navy-100"
        />
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {WHY.map((w) => (
            <li
              key={w.title}
              className="rounded-[var(--radius-card)] border border-white/10 bg-white/5 p-6"
            >
              <Icon name={w.icon} size={26} className="text-sky-300" />
              <h3 className="mt-4 text-lg text-white">{w.title}</h3>
              <p className="mt-2 text-[0.9375rem] text-navy-100">{w.body}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section>
        <SectionHeading
          eyebrow="How it works"
          title="Book your flight in three steps"
          align="center"
        />
        <div className="relative mx-auto max-w-5xl">
          {/* Dashed flight path between the steps, with a plane flying along it. */}
          <div
            aria-hidden
            className="fly-track absolute inset-x-[16.6%] top-10 hidden border-t-2 border-dashed border-sky-200 md:block dark:border-navy-600"
          >
            <span className="fly-across absolute -top-[0.9rem] -left-4 block size-7 text-link">
              <PlaneGlyph />
            </span>
          </div>
          <ol className="relative grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((s, i) => (
              <li key={s.title} className="text-center">
                <span className="relative z-10 mx-auto grid size-20 place-items-center rounded-full bg-surface text-link shadow-raised ring-8 ring-bg">
                  <Icon name={s.icon} size={30} />
                  <span className="absolute -top-1 -right-1 grid size-7 place-items-center rounded-full bg-cta font-display text-sm font-bold text-white">
                    {i + 1}
                  </span>
                </span>
                <h3 className="mt-5 text-xl">{s.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-[0.9375rem] text-fg-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section tone="subtle">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div>
            <SectionHeading eyebrow="Blog" title="Plan smarter trips" />
            <ul className="flex flex-col gap-4">
              {guides.map((g) => (
                <li key={g.slug}>
                  <Card interactive className="relative p-5">
                    <Badge tone="primary">{TOPIC_LABELS[g.topic]}</Badge>
                    <Link
                      href={urls.guide(g.slug)}
                      className="mt-2 block font-display text-lg font-bold after:absolute after:inset-0 hover:text-link"
                    >
                      {g.title}
                    </Link>
                    <p className="mt-1 line-clamp-2 text-sm text-fg-muted">{g.description}</p>
                  </Card>
                </li>
              ))}
            </ul>
            <ButtonLink href={urls.guides()} variant="secondary" className="mt-6">
              Read the blog <Icon name="arrow-right" size={18} />
            </ButtonLink>
          </div>
          <FaqList faqs={HOME_FAQS} id="home-faq" />
        </div>
      </Section>
    </>
  );
}
