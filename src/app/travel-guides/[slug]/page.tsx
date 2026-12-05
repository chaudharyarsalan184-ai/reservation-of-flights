import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  Breadcrumbs,
  FaqList,
  RelatedLinks,
  SectionTitle,
  SourceList,
} from '@/components/content/blocks';
import { CoverCredit, GuideCover } from '@/components/content/guide-media';
import { Markdown } from '@/components/content/markdown';
import { LogoMark } from '@/components/layout/logo';
import { buttonClasses } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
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
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

const PROSE = 'text-[1.0625rem] leading-[1.7]';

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
  const toc = [
    ...g.sections.map((s) => ({ id: slugify(s.heading), label: s.heading })),
    ...(g.howTo ? [{ id: 'steps', label: g.howTo.name }] : []),
  ];
  const tocLinks = (
    <ol className="flex flex-col gap-0.5 text-[0.9375rem]">
      {toc.map((t, i) => (
        <li key={t.id}>
          <a
            href={`#${t.id}`}
            className="flex min-h-10 items-start gap-3 rounded-lg px-2 py-1.5 text-fg-muted hover:bg-bg-muted hover:text-link"
          >
            <span className="mt-0.5 w-5 shrink-0 font-mono text-xs font-bold text-fg-subtle tabular-nums">
              {String(i + 1).padStart(2, '0')}
            </span>
            <span>{t.label}</span>
          </a>
        </li>
      ))}
    </ol>
  );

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

      {/* Title block */}
      <header className="container-page pt-5 sm:pt-8">
        <Breadcrumbs
          items={[
            { label: 'Home', href: urls.home() },
            { label: 'Blog', href: urls.guides() },
            { label: g.title, href: urls.guide(g.slug) },
          ]}
        />
        <div className="mx-auto max-w-[52rem] pt-7 text-center sm:pt-10">
          <Badge tone="primary">{TOPIC_LABELS[g.topic]}</Badge>
          <h1 className="mt-4 text-h1 text-balance sm:text-[clamp(2.25rem,1.6rem+2.2vw,3.5rem)]">
            {g.title}
          </h1>
          <p className="mx-auto mt-4 max-w-[60ch] text-[1.0625rem] leading-relaxed text-fg-muted sm:text-lead">
            {g.description}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-fg-muted">
            <span className="inline-flex items-center gap-2">
              <LogoMark className="size-7" />
              <span className="font-semibold text-fg">{author?.name ?? 'Editorial team'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="calendar" size={15} className="text-fg-subtle" />
              <time dateTime={g.updated}>Updated {fmtDate(g.updated)}</time>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="clock" size={15} className="text-fg-subtle" />
              {minutes} min read
            </span>
          </div>
        </div>
      </header>

      {/* Cover: edge to edge on phones, a wide rounded panel from tablets up */}
      <figure className="mt-7 sm:container-page sm:mt-10">
        <div className="relative mx-auto aspect-[4/3] max-w-[72rem] overflow-hidden bg-bg-muted sm:aspect-[16/9] sm:rounded-[var(--radius-card)] lg:aspect-[21/9]">
          <GuideCover
            image={cover}
            priority
            sizes="(min-width: 1280px) 1152px, 100vw"
            label={TOPIC_LABELS[g.topic]}
          />
          <CoverCredit credit={cover?.credit} />
        </div>
      </figure>

      {/* Body */}
      <div className="container-page grid gap-10 py-[clamp(2rem,1.5rem+3vw,4rem)] lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-14 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="mx-auto flex w-full max-w-[72ch] min-w-0 flex-col gap-11 lg:mx-0 lg:gap-14">
          <div className="flex flex-col gap-6">
            <p className="border-l-4 border-primary bg-primary-soft/50 py-4 pr-5 pl-5 text-[1.0625rem] leading-relaxed font-medium text-fg">
              <span className="mb-1 block text-xs font-bold tracking-wide text-link uppercase">
                In short
              </span>
              {g.summary}
            </p>
            <details className="group rounded-[var(--radius-card)] border border-border bg-surface lg:hidden">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 font-semibold select-none [&::-webkit-details-marker]:hidden">
                In this guide
                <span className="inline-flex items-center gap-2 text-sm font-normal text-fg-muted">
                  {toc.length} sections
                  <Icon
                    name="chevron-down"
                    size={18}
                    className="transition-transform duration-200 group-open:rotate-180"
                  />
                </span>
              </summary>
              <div className="border-t border-border px-2 py-2">{tocLinks}</div>
            </details>
          </div>

          {g.sections.map((s, i) => (
            <section key={s.heading} aria-labelledby={slugify(s.heading)} className="scroll-mt-28">
              <p className="font-mono text-xs font-bold text-link tabular-nums">
                {String(i + 1).padStart(2, '0')}
              </p>
              <h2 id={slugify(s.heading)} className="mt-1.5 text-h2 text-balance">
                {s.heading}
              </h2>
              <Markdown text={s.body} className={`mt-4 ${PROSE}`} />
            </section>
          ))}

          {g.howTo ? (
            <section aria-labelledby="steps" className="scroll-mt-28">
              <SectionTitle id="steps">{g.howTo.name}</SectionTitle>
              <ol className="mt-6 flex flex-col gap-3">
                {g.howTo.steps.map((step, i) => (
                  <li
                    key={step.name}
                    className="flex gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-fg">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="font-display text-base font-bold">{step.name}</h3>
                      <p className="mt-1 text-[0.9375rem] leading-relaxed text-fg-muted">
                        {step.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {/* Booking call to action */}
          <aside
            aria-label="Book a flight"
            className="relative overflow-hidden rounded-[var(--radius-card)] bg-band p-6 text-band-fg sm:p-8"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_90%_at_90%_0%,rgb(30_107_255/0.45),transparent_60%)]"
            />
            <div className="relative">
              <p className="font-display text-xl font-extrabold sm:text-2xl">Ready to book?</p>
              <p className="mt-2 max-w-[50ch] text-[0.9375rem] text-navy-100">
                Compare live fares from hundreds of airlines, then let a real agent confirm every
                detail by phone.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/#flight-search" className={buttonClasses('cta', 'md')}>
                  <Icon name="search" /> Search flights
                </Link>
                <Link
                  href={urls.contact()}
                  className={buttonClasses(
                    'secondary',
                    'md',
                    'border-white/30 bg-white/10 text-white hover:bg-white/20',
                  )}
                >
                  Talk to an agent
                </Link>
              </div>
            </div>
          </aside>

          <FaqList faqs={g.faqs} />

          {g.sources.length ? (
            <div className="rounded-[var(--radius-card)] border border-border bg-bg-subtle p-5">
              <SourceList sources={g.sources} title="Sources" />
            </div>
          ) : null}

          {author ? (
            <aside
              className="flex gap-4 rounded-[var(--radius-card)] border border-border p-5"
              aria-label="About the author"
            >
              <LogoMark className="size-11 shrink-0" />
              <div className="min-w-0">
                <p className="font-semibold">{author.name}</p>
                <p className="text-sm text-fg-muted">{author.role}</p>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-fg-muted">{author.bio}</p>
                <Link
                  href={urls.editorialPolicy()}
                  className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-link hover:underline"
                >
                  Read our editorial policy
                </Link>
              </div>
            </aside>
          ) : null}

          <RelatedLinks id="related" title="Related guides and routes" links={related} />
        </div>

        {/* Sticky table of contents (desktop) */}
        <aside className="hidden min-w-0 lg:block" aria-labelledby="toc">
          <div className="sticky top-[calc(var(--header-h)+1.5rem)] rounded-[var(--radius-card)] border border-border bg-surface p-3">
            <p
              id="toc"
              className="px-2 pt-1 pb-2 text-xs font-bold tracking-wide text-fg-subtle uppercase"
            >
              In this guide
            </p>
            {tocLinks}
            <div className="mt-2 border-t border-border px-2 pt-3 text-sm text-fg-muted">
              Published <time dateTime={g.published}>{fmtDate(g.published)}</time>
            </div>
          </div>
        </aside>
      </div>
    </article>
  );
}
