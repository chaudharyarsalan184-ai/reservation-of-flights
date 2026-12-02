import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { BookingFlowClient } from '@/components/booking/booking-flow-client';
import { buttonClasses } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/primitives';
import { getSession } from '@/lib/booking/session.server';
import { airportCityLabel } from '@/lib/search/airports-all.server';
import { buildSearchUrl } from '@/lib/search/params';

export const metadata: Metadata = {
  title: 'Complete your booking request',
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ id: string }> };

async function Booking({ params }: Props) {
  await connection();
  const { id } = await params;
  const session = getSession(id);

  if (!session) {
    return (
      <div className="container-page flex min-h-[50dvh] flex-col items-start justify-center py-16">
        <h1 className="text-h1">This booking has expired</h1>
        <p className="mt-4 max-w-xl text-lead text-fg-muted">
          For your security, booking pages expire after an hour. Search again to see current fares.
        </p>
        <Link href="/#flight-search" className={buttonClasses('cta', 'lg', 'mt-8')}>
          Search flights
        </Link>
      </div>
    );
  }
  if (session.status === 'submitted') redirect(`/booking/${id}/confirmation/`);

  const { search } = session;
  return (
    <>
      <section className="w-full border-b border-border bg-bg-subtle">
        <div className="container-wide py-6">
          <p className="text-sm font-semibold text-link">Booking request</p>
          <h1 className="mt-1 text-h2">
            {airportCityLabel(search.from)} to {airportCityLabel(search.to)}
          </h1>
          <Link
            href={buildSearchUrl(search)}
            className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-link hover:underline"
          >
            Choose a different flight
          </Link>
        </div>
      </section>
      <div className="container-wide py-8 md:py-10">
        <BookingFlowClient sessionId={session.id} offer={session.offer} search={search} />
      </div>
    </>
  );
}

export default function BookingPage(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="container-wide py-10">
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <Booking {...props} />
    </Suspense>
  );
}
