import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { ItinerarySummary } from '@/components/booking/itinerary-summary';
import { buttonClasses } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Callout, Card, Skeleton } from '@/components/ui/primitives';
import { getSession } from '@/lib/booking/session.server';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Booking request received',
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ id: string }> };

async function Confirmation({ params }: Props) {
  await connection();
  const { id } = await params;
  const session = getSession(id);
  if (!session || session.status !== 'submitted') redirect(`/booking/${id}/`);
  const travelers = session.search.adults + session.search.children + session.search.infants;
  const steps = [
    `A travel agent calls you${SITE.callbackWithinMinutes ? ` within about ${SITE.callbackWithinMinutes} minutes during opening hours` : ' shortly'} to confirm the fare, seats and traveler details.`,
    'Your agent explains how to pay. We never ask for card details by email or on this website.',
    'Once you pay, your agent issues the tickets and emails your e-ticket confirmation.',
  ];

  return (
    <div className="container-wide grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:py-14">
      <div>
        <p className="flex items-center gap-2 font-semibold text-success-700">
          <Icon name="check-circle" size={22} /> Request received
        </p>
        <h1 className="mt-2 text-h1">Thank you. An agent will call you shortly.</h1>
        {session.dryRun ? (
          <Callout tone="warning" title="Test mode" className="mt-6">
            This request was recorded in test mode (BOOKING_MODE=dry-run) and was not sent to the
            booking system.
          </Callout>
        ) : null}
        <Card className="mt-6 p-6">
          <p className="text-sm text-fg-muted">Your booking reference</p>
          <p className="mt-1 font-mono text-3xl font-bold tracking-wider">{session.reference}</p>
          {/* TODO-OWNER: confirm the CRM emails the reference to the customer; otherwise reword. */}
          <p className="mt-2 text-sm text-fg-muted">
            Keep this reference for any questions about your trip.
          </p>
        </Card>
        <h2 className="mt-10 text-h3">What happens next</h2>
        <ol className="mt-4 flex flex-col gap-4">
          {steps.map((t, i) => (
            <li key={t} className="flex gap-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-fg">
                {i + 1}
              </span>
              <p className="pt-1.5">{t}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-sm text-fg-muted">
          Fares are not guaranteed until your tickets are issued. If the price changes before then,
          your agent will tell you before anything is booked.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className={buttonClasses('primary', 'md')}>
            Back to home
          </Link>
          <Link href="/contact-us/#manage-booking" className={buttonClasses('secondary', 'md')}>
            Change or cancel this request
          </Link>
        </div>
      </div>
      <aside aria-label="Trip summary">
        <Card className="p-6">
          <p className="mb-4 font-display text-lg font-bold">Your trip</p>
          <ItinerarySummary offer={session.offer} travelers={travelers} />
        </Card>
      </aside>
    </div>
  );
}

export default function ConfirmationPage(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="container-wide py-10">
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <Confirmation {...props} />
    </Suspense>
  );
}
