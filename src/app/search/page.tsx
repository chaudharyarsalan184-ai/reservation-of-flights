import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { PageHero } from '@/components/content/blocks';
import { QuickSearchForm } from '@/components/search/quick-search-form';
import { Callout } from '@/components/ui/primitives';
import { urls } from '@/lib/catalog';
import { CABIN_LABELS, parseSearchParams } from '@/lib/search/params';

export const metadata: Metadata = {
  title: 'Flight search results',
  robots: { index: false, follow: true },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Placeholder until Phase 5 builds live results, filters and booking on /search/. */
async function SearchSummary({ searchParams }: Props) {
  await connection();
  const parsed = parseSearchParams(await searchParams);
  if (!parsed.success) {
    return (
      <Callout tone="warning" title="Please check your search">
        <ul className="list-disc pl-5">
          {parsed.error.issues.map((i) => (
            <li key={i.path.join('.') + i.message}>{i.message}</li>
          ))}
        </ul>
      </Callout>
    );
  }
  const s = parsed.data;
  return (
    <Callout
      tone="info"
      title={`${s.from} → ${s.to}, ${s.depart}${s.return ? ` to ${s.return}` : ''}`}
    >
      {s.adults} adult{s.adults > 1 ? 's' : ''}
      {s.children ? `, ${s.children} child${s.children > 1 ? 'ren' : ''}` : ''}
      {s.infants ? `, ${s.infants} infant${s.infants > 1 ? 's' : ''}` : ''} ·{' '}
      {CABIN_LABELS[s.cabin]}. Live results, filters and booking requests arrive in the next build
      phase.
    </Callout>
  );
}

export default function SearchPage(props: Props) {
  return (
    <>
      <PageHero
        tone="subtle"
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Search', href: urls.search() },
        ]}
        title="Flight search"
        summary="Live flight results are being built. Your search parameters are shown below so links from route and deal pages can be checked end to end."
      />
      <div className="container-page grid gap-8 py-12 lg:grid-cols-[minmax(0,1fr)_28rem]">
        <Suspense fallback={null}>
          <SearchSummary {...props} />
        </Suspense>
        <QuickSearchForm id="search-again" title="Change search" />
      </div>
    </>
  );
}
