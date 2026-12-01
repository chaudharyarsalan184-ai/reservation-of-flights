import type { Metadata } from 'next';
import Link from 'next/link';
import { ContentLayout, PageHero, SectionTitle } from '@/components/content/blocks';
import { Card } from '@/components/ui/primitives';
import { AIRLINES, urls } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Airline Guides: Baggage, Cabins & Routes',
  description:
    'Guides to major US and international airlines: alliances, hubs, cabins, baggage rules and the routes they fly nonstop. Compare airlines before you book.',
  path: urls.airlines(),
});

export default function AirlinesHubPage() {
  const groups = ['oneworld', 'SkyTeam', 'Star Alliance', 'None'].map((alliance) => ({
    alliance,
    airlines: AIRLINES.filter(
      (a) =>
        (content.airline(a.slug)?.facts.alliance ?? 'None').toLowerCase() ===
        alliance.toLowerCase(),
    ),
  }));
  return (
    <>
      <PageHero
        tone="subtle"
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Airlines', href: urls.airlines() },
        ]}
        title="Airline guides"
        summary={`Compare ${AIRLINES.length} major airlines that fly from the US. Each guide covers the airline's alliance and loyalty program, main hubs, cabin classes, how its baggage rules work and the popular routes it flies nonstop, with links to the official airline pages for the latest details.`}
      />
      <ContentLayout>
        {groups
          .filter((g) => g.airlines.length)
          .map((g) => (
            <section key={g.alliance} aria-labelledby={`al-${g.alliance}`}>
              <SectionTitle id={`al-${g.alliance}`}>
                {g.alliance === 'None'
                  ? 'Airlines outside the big alliances'
                  : `${g.alliance} airlines`}
              </SectionTitle>
              <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {g.airlines.map((a) => {
                  const c = content.airline(a.slug);
                  return (
                    <li key={a.slug}>
                      <Card interactive className="relative flex h-full flex-col p-5">
                        <span className="grid size-11 place-items-center rounded-full bg-primary-soft font-display text-sm font-bold text-sky-700">
                          {a.iata}
                        </span>
                        <Link
                          href={urls.airline(a.slug)}
                          className="mt-3 font-display text-lg font-bold after:absolute after:inset-0 hover:text-primary"
                        >
                          {a.name}
                        </Link>
                        {c ? (
                          <p className="mt-2 line-clamp-3 text-sm text-fg-muted">{c.summary}</p>
                        ) : null}
                      </Card>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
      </ContentLayout>
    </>
  );
}
