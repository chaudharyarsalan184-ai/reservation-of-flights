'use client';

import dynamic from 'next/dynamic';

/**
 * The booking form restores a saved draft from sessionStorage, so it renders in the browser
 * only (the page is noindex and private, so there is nothing to server-render for crawlers).
 */
export const BookingFlowClient = dynamic(
  () => import('./booking-flow').then((m) => m.BookingFlow),
  {
    ssr: false,
    loading: () => (
      <div className="grid gap-4" aria-busy="true" aria-label="Loading booking form">
        <div className="h-8 w-2/3 skeleton rounded-lg" />
        <div className="h-64 w-full skeleton rounded-[var(--radius-card)]" />
      </div>
    ),
  },
);
