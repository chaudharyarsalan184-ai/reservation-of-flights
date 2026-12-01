import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import {
  ContentLayout,
  ContentSections,
  FaqList,
  PageHero,
  RelatedLinks,
  SectionTitle,
} from '@/components/content/blocks';
import { Markdown } from '@/components/content/markdown';
import { DealGrid, DealGridSkeleton, NoDealsMessage } from '@/components/fares/deal-cards';
import { buttonClasses } from '@/components/ui/button';
import { Card } from '@/components/ui/primitives';
import { DEAL_CATEGORIES, urls } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { pageMetadata } from '@/lib/seo/metadata';

export const generateStaticParams = () => DEAL_CATEGORIES.map((c) => ({ category: c.slug }));

type Props = { params: Promise<{ category: string }> };
const find = (slug: string) => DEAL_CATEGORIES.find((c) => c.slug === slug) ?? null;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cat = find((await params).category);
  if (!cat) return {};
  return pageMetadata({
    title: `${cat.name} Deals`,
    description: content.dealCategory(cat.slug)?.summary ?? cat.short,
    path: urls.dealCategory(cat.slug),
  });
}

export default async function DealCategoryPage({ params }: Props) {
  const cat = find((await params).category);
  if (!cat) notFound();
  const c = content.dealCategory(cat.slug);
  if (!c) notFound();
  const hasDeals = content.deals().some((d) => d.category === cat.slug && d.status === 'active');

  return (
    <>
      <PageHero
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Deals', href: urls.deals() },
          { label: cat.name, href: urls.dealCategory(cat.slug) },
        ]}
        title={`${cat.name} deals`}
        summary={c.summary}
        updated={c.updated}
      />
      <ContentLayout>
        <section aria-labelledby="deals">
          <SectionTitle id="deals">
            {hasDeals
              ? `Current ${cat.name.toLowerCase()} fares`
              : `How to get ${cat.name.toLowerCase()} fares`}
          </SectionTitle>
          <div className="mt-6">
            {hasDeals ? (
              <Suspense fallback={<DealGridSkeleton />}>
                <DealGrid
                  category={cat.slug}
                  empty={<NoDealsMessage text="We're re-checking these fares." />}
                />
              </Suspense>
            ) : (
              <Card className="p-6">
                <p className="font-semibold">Our agents quote these fares by phone.</p>
                <p className="mt-1 text-fg-muted">
                  Tell us your route and dates and a travel agent will call you with options.
                </p>
                <Link href={urls.contact()} className={buttonClasses('cta', 'md', 'mt-4')}>
                  Request a quote
                </Link>
              </Card>
            )}
          </div>
        </section>
        <section aria-labelledby="about">
          <SectionTitle id="about">About {cat.name.toLowerCase()}</SectionTitle>
          <Markdown text={c.intro} className="mt-4 max-w-[72ch]" />
        </section>
        <ContentSections sections={c.sections} idPrefix="deal-cat" />
        <FaqList faqs={c.faqs} />
        <RelatedLinks
          id="other"
          title="Other deal types"
          links={DEAL_CATEGORIES.filter((x) => x.slug !== cat.slug).map((x) => ({
            label: x.name,
            href: urls.dealCategory(x.slug),
            meta: x.short,
            icon: 'tag' as const,
          }))}
        />
      </ContentLayout>
    </>
  );
}
