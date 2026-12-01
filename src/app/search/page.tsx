import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { SearchResults } from '@/components/results/search-results';
import { CollapsibleSearch } from '@/components/search/collapsible-search';
import { SearchWidget } from '@/components/search/search-widget';
import { Callout, Skeleton } from '@/components/ui/primitives';
import { airportCityName } from '@/lib/catalog';
import { shortDate } from '@/lib/dates';
import { CABIN_LABELS } from '@/lib/search/params';
import { parseSearchParams } from '@/lib/search/parse';

export const metadata: Metadata = {
  title: 'Flight search results',
  robots: { index: false, follow: true },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

async function SearchContent({ searchParams }: Props) {
  await connection();
  const raw = await searchParams;
  const parsed = parseSearchParams(raw);
  const first = (k: string) => {
    const v = raw[k];
    return Array.isArray(v) ? v[0] : v;
  };

  if (!parsed.success) {
    const hasInput = ['from', 'to', 'depart'].some((k) => first(k));
    return (
      <>
        <section className="w-full bg-band py-8">
          <div className="container-page">
            <h1 className="mb-5 text-h2 text-white">Search flights</h1>
            <SearchWidget
              layout="bar"
              initial={{ from: first('from')?.toUpperCase(), to: first('to')?.toUpperCase() }}
            />
          </div>
        </section>
        {hasInput ? (
          <div className="container-page py-8">
            <Callout tone="warning" title="Please check your search">
              <ul className="list-disc pl-5">
                {[...new Set(parsed.error.issues.map((i) => i.message))].map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </Callout>
          </div>
        ) : null}
      </>
    );
  }

  const s = parsed.data;
  const travelers = s.adults + s.children + s.infants;
  const key = JSON.stringify(s);

  return (
    <>
      <section className="w-full bg-band pt-6 pb-8">
        <div className="container-wide">
          <h1 className="text-h3 text-white">
            {airportCityName(s.from)} ({s.from}) to {airportCityName(s.to)} ({s.to})
          </h1>
          <p className="mt-1 text-navy-100">
            {shortDate(s.depart)}
            {s.return ? ` – ${shortDate(s.return)}` : ' · One way'} · {travelers} traveler
            {travelers > 1 ? 's' : ''} · {CABIN_LABELS[s.cabin]}
          </p>
          <CollapsibleSearch>
            <SearchWidget
              key={key}
              layout="bar"
              initial={s}
              className="mt-5"
              title="Change your search"
            />
          </CollapsibleSearch>
        </div>
      </section>
      <div className="container-wide py-8">
        <SearchResults key={key} search={s} />
      </div>
    </>
  );
}

export default function SearchPage(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="container-wide py-10">
          <Skeleton className="h-40 w-full" />
        </div>
      }
    >
      <SearchContent {...props} />
    </Suspense>
  );
}
