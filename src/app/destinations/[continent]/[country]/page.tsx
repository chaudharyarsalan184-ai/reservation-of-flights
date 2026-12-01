import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  ContentLayout,
  ContentSections,
  EntryNote,
  FaqList,
  PageHero,
  RelatedLinks,
  SectionTitle,
} from '@/components/content/blocks';
import { CityCards } from '@/components/content/destination-cards';
import { Markdown } from '@/components/content/markdown';
import { FactList } from '@/components/ui/primitives';
import {
  CITIES,
  COUNTRIES,
  ROUTES,
  getContinent,
  getCountry,
  inSentence,
  routeLabel,
  urls,
} from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { JsonLd } from '@/components/seo/json-ld';
import { destinationLd, withContext } from '@/lib/seo/schema';
import { pageMetadata } from '@/lib/seo/metadata';

export const generateStaticParams = () =>
  COUNTRIES.map((c) => ({ continent: c.continent, country: c.slug }));

type Props = { params: Promise<{ continent: string; country: string }> };

async function resolve(params: Props['params']) {
  const { continent, country } = await params;
  const co = getCountry(country);
  return co && co.continent === continent
    ? { country: co, continent: getContinent(continent)! }
    : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await resolve(params);
  if (!r) return {};
  return pageMetadata({
    title: `${r.country.name} Travel Guide: Entry Rules & Flights`,
    description:
      content.country(r.country.slug)?.summary ?? `Travel guide to ${inSentence(r.country.name)}.`,
    path: urls.country(r.country.slug),
  });
}

export default async function CountryPage({ params }: Props) {
  const r = await resolve(params);
  if (!r) notFound();
  const { country, continent } = r;
  const c = content.country(country.slug);
  if (!c) notFound();
  const cities = CITIES.filter((ci) => ci.country === country.slug);
  const routes = ROUTES.filter((ro) => cities.some((ci) => ci.slug === ro.to));
  const isDomestic = country.slug === 'united-states' || country.slug === 'puerto-rico';

  return (
    <>
      <JsonLd
        data={withContext(
          destinationLd({
            kind: 'Country',
            name: country.name,
            url: urls.country(country.slug),
            description: c.summary,
            containedIn: continent.name,
          }),
        )}
      />
      <PageHero
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Destinations', href: urls.destinations() },
          { label: continent.name, href: urls.continent(continent.slug) },
          { label: country.name, href: urls.country(country.slug) },
        ]}
        eyebrow={country.kind === 'territory' ? 'US territory' : continent.name}
        title={`${country.name} travel guide`}
        summary={c.summary}
        updated={c.updated}
      />
      <ContentLayout>
        <section aria-labelledby="overview">
          <SectionTitle id="overview">About {inSentence(country.name)}</SectionTitle>
          <Markdown text={c.overview} className="mt-4 max-w-[72ch]" />
        </section>
        <section aria-labelledby="essentials">
          <SectionTitle id="essentials">{country.name} travel essentials</SectionTitle>
          <FactList
            className="mt-6"
            facts={[
              { label: 'Currency', value: c.essentials.currency, icon: 'credit-card' },
              { label: 'Languages', value: c.essentials.languages, icon: 'globe' },
              { label: 'Plugs and voltage', value: c.essentials.plugTypes, icon: 'zap' },
              { label: 'Time zones', value: c.essentials.timeZones, icon: 'clock' },
            ]}
          />
        </section>
        <section aria-labelledby="entry">
          <SectionTitle id="entry">
            {isDomestic
              ? `What ID do you need to fly to ${inSentence(country.name)}?`
              : `Do US citizens need a visa for ${inSentence(country.name)}?`}
          </SectionTitle>
          <div className="mt-6">
            <EntryNote
              title="Check the official rules before you book"
              summary={c.entry.summary}
              sources={c.entry.sources}
            />
          </div>
        </section>
        <section aria-labelledby="cities">
          <SectionTitle id="cities">Cities in {inSentence(country.name)}</SectionTitle>
          <CityCards cities={cities} />
        </section>
        <ContentSections sections={c.sections} idPrefix="country" />
        <FaqList faqs={c.faqs} />
        <RelatedLinks
          id="flights"
          title={`Flights to ${inSentence(country.name)}`}
          links={routes.map((ro) => ({
            label: routeLabel(ro),
            href: urls.route(ro.slug),
            meta: `${ro.fromIata} → ${ro.toIata}`,
          }))}
        />
      </ContentLayout>
    </>
  );
}
