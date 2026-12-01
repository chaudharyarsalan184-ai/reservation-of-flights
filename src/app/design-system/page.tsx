import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import fixture from '@/lib/api/__fixtures__/search-jfk-lhr.json';
import { mapSearchResponse } from '@/lib/api/mappers';
import type { FlightOffer } from '@/lib/api/types';
import { airlineName } from '@content/airline-index';
import { Button, ButtonLink } from '@/components/ui/button';
import { Checkbox, Field, Input, Select, Textarea } from '@/components/ui/form';
import { Icon } from '@/components/ui/icon';
import { Price } from '@/components/ui/price';
import {
  Badge,
  Callout,
  Card,
  FactList,
  Section,
  SectionHeading,
  Skeleton,
} from '@/components/ui/primitives';
import { dayOffset, formatDuration, formatLocalDate, formatLocalTime } from '@/lib/format';
import { buildSearchUrl } from '@/lib/search/params';

export const metadata: Metadata = {
  title: 'Design system',
  robots: { index: false, follow: false },
};

const PALETTES = [
  {
    name: 'navy',
    use: 'Headings, dark bands, trust',
    steps: [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950],
  },
  {
    name: 'sky',
    use: 'Primary actions, links, focus',
    steps: [50, 100, 200, 300, 400, 500, 600, 700, 800, 900],
  },
  {
    name: 'coral',
    use: 'Booking CTAs only (600 with white text)',
    steps: [50, 100, 200, 300, 400, 500, 600, 700, 800, 900],
  },
  {
    name: 'ink',
    use: 'Neutrals, borders, muted text',
    steps: [50, 100, 200, 300, 400, 500, 600, 700, 800, 900],
  },
] as const;

const sampleOffers = mapSearchResponse(fixture).offers;

function Block({
  title,
  children,
  note,
}: {
  title: string;
  children: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className="border-t border-border py-10 first:border-t-0 first:pt-0">
      <h2 className="text-h3">{title}</h2>
      {note ? <p className="mt-1 max-w-3xl text-fg-muted">{note}</p> : null}
      <div className="mt-6">{children}</div>
    </div>
  );
}

function FlightLeg({ offer, index }: { offer: FlightOffer; index: number }) {
  const it = offer.itineraries[index]!;
  const first = it.segments[0]!;
  const last = it.segments[it.segments.length - 1]!;
  const plusDays = dayOffset(first.departLocal, last.arriveLocal);
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
      <div>
        <p className="font-display text-xl font-bold tabular-nums sm:text-2xl">
          {formatLocalTime(first.departLocal)}
        </p>
        <p className="text-sm text-fg-muted">
          {first.from} · {formatLocalDate(first.departLocal)}
        </p>
      </div>
      <div className="flex min-w-24 flex-col items-center text-center sm:min-w-40">
        <span className="text-xs text-fg-muted">{formatDuration(it.durationMinutes)}</span>
        <span className="relative my-1.5 h-px w-full bg-border-strong">
          <Icon
            name="plane"
            size={16}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-surface text-primary"
          />
        </span>
        <span
          className={
            it.stops
              ? 'text-xs font-medium text-warning-600'
              : 'text-xs font-medium text-success-700'
          }
        >
          {it.stops === 0
            ? 'Nonstop'
            : `${it.stops} stop${it.stops > 1 ? 's' : ''} · ${it.layovers.map((l) => l.airport).join(', ')}`}
        </span>
      </div>
      <div className="text-right">
        <p className="font-display text-xl font-bold tabular-nums sm:text-2xl">
          {formatLocalTime(last.arriveLocal)}
          {plusDays > 0 ? (
            <sup className="ml-0.5 text-xs font-semibold text-coral-700">+{plusDays}</sup>
          ) : null}
        </p>
        <p className="text-sm text-fg-muted">
          {last.to} · {formatLocalDate(last.arriveLocal)}
        </p>
      </div>
    </div>
  );
}

function ComponentSampler() {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap gap-3">
        <Button variant="cta">
          <Icon name="search" /> Search flights
        </Button>
        <Button variant="primary">Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge tone="primary" icon="plane">
          Nonstop
        </Badge>
        <Badge tone="coral" icon="tag">
          Deal
        </Badge>
        <Badge tone="success" icon="check">
          Bag included
        </Badge>
        <Badge>Economy</Badge>
      </div>
      <Field label="Email" hint="We send your booking reference here.">
        {(p) => <Input {...p} type="email" placeholder="you@example.com" />}
      </Field>
      <Callout tone="info" title="Our agent will call you">
        A travel agent confirms the fare and seats by phone before anything is charged.
      </Callout>
    </div>
  );
}

export default function DesignSystemPage() {
  const [nonstop, oneStop, roundTrip] = sampleOffers;
  return (
    <div>
      {/* Full-bleed hero band */}
      <section className="relative w-full overflow-hidden bg-band text-band-fg">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_85%_10%,rgb(30_107_255/0.45),transparent_60%),radial-gradient(40%_60%_at_10%_100%,rgb(255_91_58/0.25),transparent_60%)]"
        />
        <div className="relative container-page py-[clamp(3rem,2rem+5vw,7rem)]">
          <Badge tone="inverse" icon="sparkles">
            Phase 1 · internal, not indexed
          </Badge>
          <h1 className="mt-5 max-w-4xl text-display text-white">
            Reservation of Flights design system
          </h1>
          <p className="mt-5 max-w-2xl text-lead text-navy-100">
            Tokens, type, controls and patterns that every page is built from. Navy for trust, sky
            blue for action, coral only where someone is about to book.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="#components" variant="cta" size="lg">
              View components <Icon name="arrow-right" />
            </ButtonLink>
            <ButtonLink href="#dark" variant="inverse" size="lg">
              Dark mode preview
            </ButtonLink>
          </div>
        </div>
      </section>

      <Section>
        <Block
          title="Colour"
          note="Semantic tokens (bg, fg, primary, cta, border…) map to these scales and swap in dark mode."
        >
          <div className="grid gap-8">
            {PALETTES.map((p) => (
              <div key={p.name}>
                <p className="mb-3 text-sm">
                  <span className="font-semibold capitalize">{p.name}</span>
                  <span className="text-fg-muted"> — {p.use}</span>
                </p>
                <div className="grid grid-cols-5 gap-2 sm:grid-cols-11">
                  {p.steps.map((s) => (
                    <div key={s}>
                      <div
                        className="h-14 rounded-xl border border-black/5"
                        style={{ background: `var(--color-${p.name}-${s})` }}
                      />
                      <p className="mt-1 text-xs text-fg-muted tabular-nums">{s}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Block>

        <Block
          title="Typography"
          note="Plus Jakarta Sans for headings, Inter for text. Sizes are fluid (clamp) between 360px and 1440px."
        >
          <div className="grid gap-5">
            <p className="font-display text-display font-extrabold">
              Display · Fly further for less
            </p>
            <p className="font-display text-h1 font-bold">
              H1 · Cheap flights from New York to London
            </p>
            <p className="font-display text-h2 font-bold">H2 · How long is the flight?</p>
            <p className="font-display text-h3 font-bold">H3 · Airports at both ends</p>
            <p className="max-w-[70ch] text-lead text-fg-muted">
              Lead · The direct answer paragraph that opens every page: forty to sixty words that
              answer the main question before the detail begins.
            </p>
            <p className="max-w-[70ch]">
              Body · Long-form text is capped at roughly 72 characters per line, even on a 2560px
              monitor, so it stays comfortable to read.{' '}
              <a className="font-medium text-link underline underline-offset-4" href="#components">
                Inline links
              </a>{' '}
              use the link token.
            </p>
            <p className="text-sm text-fg-muted">Small · Captions, hints and timestamps.</p>
          </div>
        </Block>

        <Block
          title="Buttons"
          note="Minimum height 44px on every size. Coral is reserved for booking actions."
        >
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="cta" size="lg">
              <Icon name="search" /> Search flights
            </Button>
            <Button variant="cta">Request callback</Button>
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="primary" size="sm">
              Small
            </Button>
            <Button variant="cta" disabled>
              Disabled
            </Button>
          </div>
        </Block>

        <Block
          title="Form controls"
          note="Labels, hints and errors are linked to the control for screen readers."
        >
          <div id="components" className="grid max-w-4xl gap-6 md:grid-cols-2">
            <Field label="First name" required hint="As shown on your passport.">
              {(p) => <Input {...p} autoComplete="given-name" placeholder="Jane" />}
            </Field>
            <Field label="Email" required error="Enter a valid email address">
              {(p) => <Input {...p} type="email" autoComplete="email" defaultValue="jane@" />}
            </Field>
            <Field label="Cabin">
              {(p) => (
                <Select {...p} defaultValue="economy">
                  <option value="economy">Economy</option>
                  <option value="premium-economy">Premium Economy</option>
                  <option value="business">Business</option>
                  <option value="first">First</option>
                </Select>
              )}
            </Field>
            <Field
              label="Phone"
              hint="US number. An agent calls this number to confirm your booking."
            >
              {(p) => (
                <Input
                  {...p}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  placeholder="(555) 123-4567"
                />
              )}
            </Field>
            <Field label="Message" className="md:col-span-2">
              {(p) => <Textarea {...p} placeholder="How can we help?" />}
            </Field>
            <Checkbox label="I agree to the terms and conditions and privacy policy." />
          </div>
        </Block>

        <Block title="Badges & callouts">
          <div className="flex flex-wrap gap-2">
            <Badge tone="primary" icon="plane">
              Nonstop
            </Badge>
            <Badge tone="success" icon="check">
              Free cancellation
            </Badge>
            <Badge tone="warning" icon="clock">
              Long layover
            </Badge>
            <Badge tone="danger">Airport change</Badge>
            <Badge tone="coral" icon="tag">
              Last-minute deal
            </Badge>
            <Badge>Economy</Badge>
          </div>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <Callout tone="info" title="Fares are confirmed by an agent">
              After you send a booking request, a travel agent calls to confirm the fare and seats.
              No card details are collected online.
            </Callout>
            <Callout tone="success" title="Booking request received">
              Your reference is ROF-123456.
            </Callout>
            <Callout tone="warning" title="Visa may be required">
              Check the official government website before you travel.
            </Callout>
            <Callout tone="danger" title="Search is unavailable">
              Please try again in a minute.
            </Callout>
          </div>
        </Block>

        <Block
          title="Key facts"
          note="Definition lists for route, airport and destination facts. Estimates are labelled."
        >
          <FactList
            columns={3}
            facts={[
              { label: 'Example origin', value: 'New York (JFK)', icon: 'takeoff' },
              { label: 'Example destination', value: 'London (LHR)', icon: 'landing' },
              { label: 'Fastest nonstop seen', value: '6h 50m', icon: 'clock' },
              { label: 'Time difference', value: '+5 hours', icon: 'globe', estimate: true },
              { label: 'Airlines in sample', value: '17', icon: 'plane' },
              {
                label: 'Example value',
                value: 'With an estimate marker',
                icon: 'info',
                estimate: true,
              },
            ]}
          />
        </Block>
      </Section>

      <Section tone="subtle" width="wide">
        <Block
          title="Flight result preview (real API data)"
          note="Three offers captured from the live SkyFaresHub API on December 1, 2026 (JFK → LHR, January 2027). Times are the airports' local times, shown without timezone conversion. Example only: these fares are not current."
        >
          <div className="grid gap-4">
            {[nonstop, oneStop, roundTrip].filter(Boolean).map((offer) => (
              <Card key={offer!.id} interactive className="p-5 md:p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
                  <div className="flex items-center gap-3 lg:w-48">
                    <span className="grid size-11 place-items-center rounded-full bg-primary-soft font-display text-sm font-bold text-sky-700">
                      {offer!.validatingCarrier}
                    </span>
                    <div>
                      <p className="font-semibold">{airlineName(offer!.validatingCarrier)}</p>
                      <p className="text-sm text-fg-muted">
                        {offer!.itineraries[0]!.segments.map((s) => s.flightNumber).join(', ')}
                      </p>
                    </div>
                  </div>
                  <div className="grid flex-1 gap-4">
                    {offer!.itineraries.map((_, i) => (
                      <FlightLeg key={i} offer={offer!} index={i} />
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-border pt-4 lg:w-56 lg:flex-col lg:items-end lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
                    <Price
                      amount={offer!.price.total}
                      currency={offer!.price.currency}
                      suffix={
                        offer!.price.perTraveler.length > 1
                          ? `${offer!.price.perTraveler.length} travelers`
                          : 'total'
                      }
                      checkedAt="2026-12-01T12:00:00Z"
                    />
                    <Button variant="cta" size="sm">
                      Select
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </Block>

        <Block
          title="Responsive grid"
          note="Card grids add columns on large screens instead of leaving empty space: 1 → 2 → 3 → 4 → 5 (1920px) → 6 (2560px)."
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-5 4xl:grid-cols-6">
            {['Paris', 'London', 'Tokyo', 'Dubai', 'Cancún', 'Rome'].map((city) => (
              <Card key={city} interactive className="overflow-hidden">
                <div
                  className="aspect-[4/3] bg-[linear-gradient(135deg,var(--color-sky-400),var(--color-navy-700))]"
                  aria-hidden
                />
                <div className="p-5">
                  <p className="font-display text-lg font-bold">{city}</p>
                  <p className="mt-1 text-sm text-fg-muted">
                    Image placeholder · photo supplied later
                  </p>
                  <a
                    href={buildSearchUrl({
                      from: 'JFK',
                      to: 'LHR',
                      depart: '2027-01-20',
                      return: '2027-01-27',
                    })}
                    className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-link"
                  >
                    Example search link <Icon name="chevron-right" size={16} />
                  </a>
                </div>
              </Card>
            ))}
          </div>
        </Block>

        <Block title="Loading skeletons">
          <Card className="grid gap-4 p-6">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </Card>
        </Block>
      </Section>

      <section id="dark" className="dark w-full bg-bg text-fg">
        <div className="container-page section-y">
          <SectionHeading
            eyebrow="Tokens"
            title="Dark mode preview"
            description="The same components with the dark token set. A toggle can be added later without restyling."
          />
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <ComponentSampler />
            </Card>
            <Card className="p-6">
              <FactList
                columns={1}
                facts={[
                  { label: 'Surface', value: 'Navy 950 / #0E1B2E', icon: 'info' },
                  { label: 'Primary', value: 'Sky 400', icon: 'plane' },
                  { label: 'CTA', value: 'Coral 600 with white text', icon: 'tag' },
                ]}
              />
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
