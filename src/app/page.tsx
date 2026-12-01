import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { airlineName } from '@content/airline-index';
import { FaqList } from '@/components/content/blocks';
import { CityCards } from '@/components/content/destination-cards';
import { DealGrid, DealGridSkeleton, NoDealsMessage } from '@/components/fares/deal-cards';
import { FromPrice } from '@/components/fares/route-fares';
import { QuickSearchForm } from '@/components/search/quick-search-form';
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

const STEPS = [
  {
    title: 'Search and compare',
    body: 'Enter your route and dates to see live fares from many airlines, then pick the flight that suits you.',
  },
  {
    title: 'Send your details',
    body: 'Add passenger names and your phone number. No payment details are needed at this stage.',
  },
  {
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
      {/* Hero: full-bleed band, search form is the primary action */}
      <section className="relative w-full overflow-hidden bg-band text-band-fg">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_80%_at_95%_0%,rgb(30_107_255/0.5),transparent_60%),radial-gradient(45%_70%_at_0%_100%,rgb(255_91_58/0.22),transparent_60%)]"
        />
        <div className="relative container-page grid gap-10 py-[clamp(2.5rem,1.5rem+5vw,6.5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-center xl:gap-20">
          <div>
            <Badge tone="inverse" icon="headset">
              Real agents · No card details online
            </Badge>
            <h1 className="mt-5 max-w-3xl text-display text-white">
              Cheap flights, booked with a real travel agent
            </h1>
            <p className="mt-5 max-w-2xl text-lead text-navy-100">
              Compare fares from hundreds of airlines on routes from New York, Los Angeles, Chicago,
              Miami and beyond. Pick your flight online and a travel agent calls you to confirm the
              price and seats, so you always know exactly what you are paying for.
            </p>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-[0.9375rem] text-navy-100">
              {['Fares checked daily', 'Clear price breakdown', 'Help from real people'].map(
                (t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Icon name="check-circle" size={18} className="text-sky-300" />
                    {t}
                  </li>
                ),
              )}
            </ul>
          </div>
          <QuickSearchForm />
        </div>
      </section>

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
        <CardGrid preset="compact">
          {popular.map((r) => {
            const rc = content.route(r.slug);
            return (
              <li key={r.slug}>
                <Card interactive className="relative flex h-full flex-col p-5">
                  <p className="font-mono text-sm font-bold text-primary">
                    {r.fromIata} → {r.toIata}
                  </p>
                  <Link
                    href={urls.route(r.slug)}
                    className="mt-1 font-display text-lg font-bold after:absolute after:inset-0 hover:text-primary"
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
        <CityCards cities={featured} />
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
        <ol className="mx-auto grid max-w-5xl gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="relative rounded-[var(--radius-card)] border border-border bg-surface p-6 text-center shadow-card"
            >
              <span className="mx-auto grid size-12 place-items-center rounded-full bg-primary font-display text-lg font-bold text-primary-fg">
                {i + 1}
              </span>
              <h3 className="mt-4 text-lg">{s.title}</h3>
              <p className="mt-2 text-[0.9375rem] text-fg-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section tone="subtle">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div>
            <SectionHeading eyebrow="Travel guides" title="Plan smarter trips" />
            <ul className="flex flex-col gap-4">
              {guides.map((g) => (
                <li key={g.slug}>
                  <Card interactive className="relative p-5">
                    <Badge tone="primary">{TOPIC_LABELS[g.topic]}</Badge>
                    <Link
                      href={urls.guide(g.slug)}
                      className="mt-2 block font-display text-lg font-bold after:absolute after:inset-0 hover:text-primary"
                    >
                      {g.title}
                    </Link>
                    <p className="mt-1 line-clamp-2 text-sm text-fg-muted">{g.description}</p>
                  </Card>
                </li>
              ))}
            </ul>
            <ButtonLink href={urls.guides()} variant="secondary" className="mt-6">
              All travel guides <Icon name="arrow-right" size={18} />
            </ButtonLink>
          </div>
          <FaqList faqs={HOME_FAQS} id="home-faq" />
        </div>
      </Section>
    </>
  );
}
