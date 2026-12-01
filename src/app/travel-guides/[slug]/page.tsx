import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  Breadcrumbs,
  FaqList,
  LastUpdated,
  RelatedLinks,
  SectionTitle,
  SourceList,
} from '@/components/content/blocks';
import { Markdown } from '@/components/content/markdown';
import { Badge } from '@/components/ui/primitives';
import { CITIES, ROUTES, routeLabel, urls } from '@/lib/catalog';
import { content, getAuthor } from '@/lib/content/load.server';
import { pageMetadata } from '@/lib/seo/metadata';
import { resolveImage } from '@/lib/images.server';
import { JsonLd } from '@/components/seo/json-ld';
import { articleLd, howToLd } from '@/lib/seo/schema';
import { TOPIC_LABELS } from '@/lib/content/topics';

export const generateStaticParams = () => content.guides().map((g) => ({ slug: g.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = content.guide((await params).slug);
  if (!g) return {};
  return pageMetadata({
    title: g.title,
    description: g.description,
    path: urls.guide(g.slug),
    type: 'article',
    publishedTime: g.published,
    modifiedTime: g.updated,
  });
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const fmtDate = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

export default async function GuidePage({ params }: Props) {
  const g = content.guide((await params).slug);
  if (!g) notFound();
  const author = getAuthor(g.author);
  const cover = resolveImage(g.image);
  const words = [g.summary, ...g.sections.map((s) => s.body)].join(' ').split(/\s+/).length;
  const minutes = Math.max(3, Math.round(words / 230));
  const related = [
    ...g.related.routes
      .map((r) => ROUTES.find((x) => x.slug === r))
      .filter((r) => r !== undefined)
      .map((r) => ({ label: routeLabel(r), href: urls.route(r.slug), meta: 'Flight route' })),
    ...g.related.cities
      .map((c) => CITIES.find((x) => x.slug === c))
      .filter((c) => c !== undefined)
      .map((c) => ({
        label: c.name,
        href: urls.city(c.slug),
        meta: 'Destination guide',
        icon: 'map-pin' as const,
      })),
  ];

  return (
    <article>
      <JsonLd
        data={[
          articleLd({
            title: g.title,
            description: g.description,
            url: urls.guide(g.slug),
            published: g.published,
            updated: g.updated,
            ...(cover ? { image: cover.src } : {}),
            author: {
              name: author?.name ?? 'Editorial team',
              confirmed: author?.confirmed ?? false,
            },
          }),
          ...(g.howTo ? [howToLd(g.howTo)] : []),
        ]}
      />
      <header className="w-full border-b border-border bg-bg-subtle">
        <div className="container-prose py-[clamp(2rem,1.5rem+3vw,4rem)]">
          <Breadcrumbs
            items={[
              { label: 'Home', href: urls.home() },
              { label: 'Travel guides', href: urls.guides() },
              { label: g.title, href: urls.guide(g.slug) },
            ]}
          />
          <Badge tone="primary" className="mt-6">
            {TOPIC_LABELS[g.topic]}
          </Badge>
          <h1 className="mt-3 text-h1">{g.title}</h1>
          <p className="mt-5 text-lead text-fg-muted">{g.summary}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-fg-muted">
            <span>
              By <span className="font-semibold text-fg">{author?.name ?? 'Editorial team'}</span>
            </span>
            <span>
              Published <time dateTime={g.published}>{fmtDate(g.published)}</time>
            </span>
            <LastUpdated date={g.updated} />
            <span>{minutes} min read</span>
          </div>
        </div>
      </header>

      {cover ? (
        <figure className="container-prose pt-8">
          <Image
            src={cover.src}
            alt={cover.alt}
            width={cover.width}
            height={cover.height}
            priority
            fetchPriority="high"
            sizes="(min-width: 768px) 72ch, 92vw"
            placeholder="blur"
            blurDataURL={cover.blurDataURL}
            className="h-auto w-full rounded-[var(--radius-card)]"
          />
          {cover.credit ? (
            <figcaption className="pt-2 text-xs text-fg-subtle">{cover.credit}</figcaption>
          ) : null}
        </figure>
      ) : null}

      <div className="container-prose flex flex-col gap-12 py-[clamp(2.5rem,2rem+3vw,4.5rem)]">
        <nav
          aria-labelledby="toc"
          className="rounded-[var(--radius-card)] border border-border bg-surface p-5"
        >
          <p id="toc" className="font-semibold">
            In this guide
          </p>
          <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5 text-[0.9375rem] marker:text-fg-subtle">
            {g.sections.map((s) => (
              <li key={s.heading}>
                <a
                  href={`#${slugify(s.heading)}`}
                  className="inline-flex min-h-9 items-center text-link hover:underline"
                >
                  {s.heading}
                </a>
              </li>
            ))}
            {g.howTo ? (
              <li>
                <a
                  href="#steps"
                  className="inline-flex min-h-9 items-center text-link hover:underline"
                >
                  {g.howTo.name}
                </a>
              </li>
            ) : null}
          </ol>
        </nav>

        {g.sections.map((s) => (
          <section key={s.heading} aria-labelledby={slugify(s.heading)} className="scroll-mt-28">
            <h2 id={slugify(s.heading)} className="text-h2">
              {s.heading}
            </h2>
            <Markdown text={s.body} className="mt-4" />
          </section>
        ))}

        {g.howTo ? (
          <section aria-labelledby="steps" className="scroll-mt-28">
            <SectionTitle id="steps">{g.howTo.name}</SectionTitle>
            <ol className="mt-6 flex flex-col gap-4">
              {g.howTo.steps.map((step, i) => (
                <li
                  key={step.name}
                  className="flex gap-4 rounded-2xl border border-border bg-surface p-5"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-fg">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold">{step.name}</h3>
                    <p className="mt-1 text-[0.9375rem] text-fg-muted">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        <FaqList faqs={g.faqs} />

        {g.sources.length ? (
          <div className="rounded-[var(--radius-card)] border border-border bg-bg-subtle p-5">
            <SourceList sources={g.sources} title="Sources" />
          </div>
        ) : null}

        {author ? (
          <aside
            className="rounded-[var(--radius-card)] border border-border p-5"
            aria-label="About the author"
          >
            <p className="font-semibold">{author.name}</p>
            <p className="text-sm text-fg-muted">{author.role}</p>
            <p className="mt-2 text-[0.9375rem] text-fg-muted">{author.bio}</p>
            <Link
              href={urls.editorialPolicy()}
              className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-link hover:underline"
            >
              Read our editorial policy
            </Link>
          </aside>
        ) : null}

        <RelatedLinks id="related" title="Related guides and routes" links={related} />
      </div>
    </article>
  );
}
