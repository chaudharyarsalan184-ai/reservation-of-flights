import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ContentLayout, FaqList, PageHero, SectionTitle } from '@/components/content/blocks';
import { Markdown } from '@/components/content/markdown';
import { ContactForm } from '@/components/forms/contact-form';
import { JsonLd } from '@/components/seo/json-ld';
import { Icon } from '@/components/ui/icon';
import { Callout, Card } from '@/components/ui/primitives';
import { urls } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { PAGE_SLUGS, type PageContent } from '@/lib/content/schema';
import { formatUsPhone } from '@/lib/format';
import { pageMetadata } from '@/lib/seo/metadata';
import { aboutPageLd, contactPageLd, faqPage, withContext } from '@/lib/seo/schema';
import { SITE } from '@/lib/site';

/** Company and legal pages: /about-us/, /contact-us/, /faq/, /privacy-policy/ ... */

export const generateStaticParams = () => PAGE_SLUGS.map((page) => ({ page }));

type Props = { params: Promise<{ page: string }> };

const isPageSlug = (s: string): s is (typeof PAGE_SLUGS)[number] =>
  (PAGE_SLUGS as readonly string[]).includes(s);

const anchor = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const LEGAL = new Set(['privacy-policy', 'terms-and-conditions', 'refund-policy', 'cookie-policy']);

function load(slug: string): PageContent | null {
  return isPageSlug(slug) ? content.page(slug) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = load((await params).page);
  if (!p) return {};
  return pageMetadata({ title: p.metaTitle, description: p.description, path: `/${p.slug}/` });
}

function Sections({ page }: { page: PageContent }) {
  return (
    <>
      {page.sections.map((s) => (
        <section key={s.heading} aria-labelledby={anchor(s.heading)} className="scroll-mt-28">
          <SectionTitle id={anchor(s.heading)}>{s.heading}</SectionTitle>
          <Markdown text={s.body} className="mt-4 max-w-[72ch]" />
        </section>
      ))}
    </>
  );
}

function ReachUs() {
  return (
    <Card className="p-6">
      <p className="font-display text-lg font-bold">Other ways to reach us</p>
      <ul className="mt-3 flex flex-col gap-2 text-[0.9375rem]">
        {SITE.phone ? (
          <li>
            <a
              href={`tel:${SITE.phone.e164}`}
              className="inline-flex min-h-11 items-center gap-2 font-semibold text-link"
            >
              <Icon name="phone" size={18} /> {formatUsPhone(SITE.phone.e164)}
            </a>
          </li>
        ) : null}
        {SITE.email ? (
          <li>
            <a
              href={`mailto:${SITE.email}`}
              className="inline-flex min-h-11 items-center gap-2 text-link"
            >
              <Icon name="mail" size={18} /> {SITE.email}
            </a>
          </li>
        ) : null}
        {SITE.supportHours ? (
          <li className="text-fg-muted">Support hours: {SITE.supportHours}</li>
        ) : null}
        <li>
          <Link
            href={urls.faq()}
            className="inline-flex min-h-11 items-center gap-2 text-link hover:underline"
          >
            <Icon name="info" size={18} /> Read our FAQ
          </Link>
        </li>
      </ul>
    </Card>
  );
}

export default async function CompanyPage({ params }: Props) {
  const page = load((await params).page);
  if (!page) notFound();
  const path = `/${page.slug}/`;
  const allFaqs = page.faqGroups.flatMap((g) => g.faqs);

  return (
    <>
      {page.slug === 'contact-us' ? (
        <JsonLd data={withContext(contactPageLd(path, page.description))} />
      ) : null}
      {page.slug === 'about-us' ? (
        <JsonLd data={withContext(aboutPageLd(path, page.description))} />
      ) : null}
      {allFaqs.length ? <JsonLd data={withContext(faqPage(allFaqs, path))} /> : null}
      <PageHero
        tone="subtle"
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: page.title, href: path },
        ]}
        title={page.title}
        summary={page.summary}
        updated={page.updated}
      />
      <ContentLayout sidebar={page.slug === 'contact-us' ? <ReachUs /> : undefined}>
        {page.draft ? (
          <Callout
            tone="warning"
            title={
              LEGAL.has(page.slug)
                ? 'Draft policy, pending legal review'
                : 'Draft page, pending review'
            }
          >
            This page is a draft and some details are still being confirmed. Please contact us if
            anything is unclear.
          </Callout>
        ) : null}

        {page.slug === 'contact-us' ? (
          <section aria-labelledby="send-message">
            <SectionTitle id="send-message">Send us a message</SectionTitle>
            <Card className="mt-6 p-6 sm:p-8">
              <ContactForm />
            </Card>
          </section>
        ) : null}

        <Sections page={page} />

        {page.faqGroups.map((g) => (
          <FaqList
            key={g.title}
            faqs={g.faqs}
            title={g.title}
            id={anchor(g.title)}
            jsonLd={false}
          />
        ))}
      </ContentLayout>
    </>
  );
}
