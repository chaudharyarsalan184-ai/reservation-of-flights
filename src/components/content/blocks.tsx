import Link from 'next/link';
import type { ReactNode } from 'react';
import { PlaneGlyph } from '@/components/home/hero-sky';
import { Icon, type IconName } from '@/components/ui/icon';
import { Callout } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import type { FaqItem, Section, SourceLink } from '@/lib/content/schema';
import { JsonLd } from '@/components/seo/json-ld';
import { breadcrumbList, faqPage, withContext } from '@/lib/seo/schema';
import { Markdown } from './markdown';

/* ------------------------------------------------------------ Breadcrumbs */

export interface Crumb {
  label: string;
  href: string;
}

/** Visible breadcrumbs matching the URL hierarchy (JSON-LD BreadcrumbList is added in Phase 4). */
export function Breadcrumbs({
  items,
  tone = 'default',
}: {
  items: Crumb[];
  tone?: 'default' | 'inverse';
}) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm">
      <JsonLd data={withContext(breadcrumbList(items))} />
      {/* Phones: one scrollable line with the current page truncated; wider: wraps. */}
      <ol className="flex items-center gap-x-1.5 max-sm:-mx-1 max-sm:[scrollbar-width:none] max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-1 max-sm:whitespace-nowrap sm:flex-wrap sm:gap-y-1">
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <li key={c.href} className="flex shrink-0 items-center gap-1.5">
              {last ? (
                <span
                  aria-current="page"
                  className={cn(
                    'max-sm:max-w-[62vw] max-sm:truncate',
                    tone === 'inverse' ? 'text-white' : 'font-medium text-fg',
                  )}
                >
                  {c.label}
                </span>
              ) : (
                <>
                  <Link
                    href={c.href}
                    className={cn(
                      'underline-offset-4 hover:underline',
                      tone === 'inverse'
                        ? 'text-navy-100 hover:text-white'
                        : 'text-fg-muted hover:text-link',
                    )}
                  >
                    {c.label}
                  </Link>
                  <Icon
                    name="chevron-right"
                    size={14}
                    className={tone === 'inverse' ? 'text-navy-300' : 'text-fg-subtle'}
                  />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* --------------------------------------------------------------- Updated */

export function LastUpdated({ date, className }: { date: string; className?: string }) {
  const label = new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return (
    <p className={cn('flex items-center gap-1.5 text-sm', className)}>
      <Icon name="clock" size={15} />
      Last updated <time dateTime={date}>{label}</time>
    </p>
  );
}

/* ------------------------------------------------------------------ Hero */

/**
 * Page hero: breadcrumbs, H1 and the 40–60 word direct answer (AEO), full-bleed band.
 * `aside` (e.g. a search form) sits beside the text on large screens.
 */
export function PageHero({
  crumbs,
  eyebrow,
  title,
  summary,
  updated,
  aside,
  tone = 'band',
}: {
  crumbs: Crumb[];
  eyebrow?: ReactNode;
  title: ReactNode;
  summary: string;
  updated?: string;
  aside?: ReactNode;
  tone?: 'band' | 'subtle';
}) {
  const band = tone === 'band';
  return (
    <section
      className={cn(
        'relative w-full overflow-hidden',
        band ? 'bg-band text-band-fg' : 'border-b border-border bg-bg-subtle',
      )}
    >
      {band ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_90%_at_90%_0%,rgb(30_107_255/0.4),transparent_60%),radial-gradient(40%_70%_at_0%_100%,rgb(255_91_58/0.18),transparent_60%)]"
        >
          <PlaneGlyph className="absolute -top-4 -right-6 size-[clamp(7rem,22vw,16rem)] -rotate-[24deg] text-white/[0.06]" />
        </div>
      ) : null}
      <div
        className={cn(
          'relative container-page grid gap-8 py-[clamp(1.75rem,1rem+3vw,4.5rem)] sm:gap-10',
          aside && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-center xl:gap-16',
        )}
      >
        <div className="min-w-0">
          <Breadcrumbs items={crumbs} tone={band ? 'inverse' : 'default'} />
          {eyebrow ? (
            <p
              className={cn(
                'mt-5 text-xs font-bold tracking-[0.12em] uppercase sm:mt-6 sm:text-sm sm:tracking-wide',
                band ? 'text-sky-300' : 'text-link',
              )}
            >
              {eyebrow}
            </p>
          ) : null}
          <h1
            className={cn(
              'text-h1 text-balance',
              eyebrow ? 'mt-2' : 'mt-5 sm:mt-6',
              band && 'text-white',
            )}
          >
            {title}
          </h1>
          <p
            className={cn(
              'mt-4 max-w-[68ch] text-[1.0625rem] leading-relaxed sm:mt-5 sm:text-lead',
              band ? 'text-navy-100' : 'text-fg-muted',
            )}
          >
            {summary}
          </p>
          {updated ? (
            <LastUpdated
              date={updated}
              className={cn('mt-4 sm:mt-5', band ? 'text-navy-200' : 'text-fg-subtle')}
            />
          ) : null}
        </div>
        {aside ? <div className="min-w-0">{aside}</div> : null}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- Sections */

export function ContentSections({ sections, idPrefix }: { sections: Section[]; idPrefix: string }) {
  return (
    <>
      {sections.map((s, i) => (
        <section key={s.heading} aria-labelledby={`${idPrefix}-${i}`} className="scroll-mt-28">
          <h2 id={`${idPrefix}-${i}`} className="heading-accent text-h2">
            {s.heading}
          </h2>
          <Markdown text={s.body} className="mt-5 max-w-[70ch] text-[1.0625rem] leading-[1.75]" />
        </section>
      ))}
    </>
  );
}

export function SectionTitle({
  id,
  children,
  className,
}: {
  id: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <h2 id={id} className={cn('heading-accent text-h2', className)}>
      {children}
    </h2>
  );
}

/* ------------------------------------------------------------------ FAQ */

/** Native <details>: zero JavaScript, and every answer is in the server-rendered HTML. */
export function FaqList({
  faqs,
  title = 'Frequently asked questions',
  id = 'faq',
  jsonLd = true,
}: {
  faqs: FaqItem[];
  title?: string;
  id?: string;
  /** Emit FAQPage structured data (only one FAQPage per page). */
  jsonLd?: boolean;
}) {
  if (!faqs.length) return null;
  return (
    <section aria-labelledby={id}>
      {jsonLd ? <JsonLd data={withContext(faqPage(faqs))} /> : null}
      <SectionTitle id={id}>{title}</SectionTitle>
      <div className="mt-6 divide-y divide-border overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface">
        {faqs.map((f) => (
          <details key={f.q} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-fg transition-colors hover:bg-bg-subtle [&::-webkit-details-marker]:hidden">
              <h3 className="text-base font-semibold">{f.q}</h3>
              <Icon
                name="chevron-down"
                size={20}
                className="shrink-0 text-fg-subtle transition-transform duration-200 group-open:rotate-180"
              />
            </summary>
            <Markdown text={f.a} className="px-5 pb-5 text-fg-muted" />
          </details>
        ))}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- Tips */

export function TipList({ tips, title, id }: { tips: string[]; title: string; id: string }) {
  return (
    <section aria-labelledby={id}>
      <SectionTitle id={id}>{title}</SectionTitle>
      <ul className="mt-6 grid gap-3 md:grid-cols-2">
        {tips.map((t) => (
          <li key={t} className="flex gap-3 rounded-2xl border border-border bg-surface p-4">
            <Icon name="check-circle" size={20} className="mt-0.5 shrink-0 text-success-600" />
            <span className="text-[0.9375rem] leading-relaxed">{t}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* -------------------------------------------------------------- Sources */

export function SourceList({
  sources,
  title = 'Official sources',
}: {
  sources: SourceLink[];
  title?: string;
}) {
  if (!sources.length) return null;
  return (
    <div>
      <p className="text-sm font-semibold text-fg">{title}</p>
      <ul className="mt-2 flex flex-col gap-1">
        {sources.map((s) => (
          <li key={s.url}>
            <a
              href={s.url}
              rel="noopener"
              className="inline-flex min-h-9 items-center gap-1.5 text-sm text-link underline-offset-4 hover:underline"
            >
              {s.label}
              <Icon name="external-link" size={14} />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Entry/visa note with official links, always phrased as "check before you travel". */
export function EntryNote({
  title,
  summary,
  sources,
}: {
  title: string;
  summary: string;
  sources: SourceLink[];
}) {
  return (
    <Callout tone="warning" title={title}>
      <Markdown text={summary} className="text-[0.9375rem] text-inherit" />
      <div className="mt-3">
        <SourceList sources={sources} />
      </div>
    </Callout>
  );
}

/* --------------------------------------------------------- Related links */

export interface RelatedLink {
  label: string;
  href: string;
  meta?: string;
  icon?: IconName;
}

export function RelatedLinks({
  title,
  links,
  id,
}: {
  title: string;
  links: RelatedLink[];
  id: string;
}) {
  if (!links.length) return null;
  return (
    <section aria-labelledby={id}>
      <SectionTitle id={id}>{title}</SectionTitle>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="group flex h-full min-h-14 items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-card"
            >
              <Icon name={l.icon ?? 'plane'} size={20} className="shrink-0 text-link" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold group-hover:text-link">{l.label}</span>
                {l.meta ? <span className="block text-sm text-fg-muted">{l.meta}</span> : null}
              </span>
              <Icon
                name="chevron-right"
                size={18}
                className="shrink-0 text-fg-subtle group-hover:text-link"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ----------------------------------------------------- Two-column layout */

/** Article column (readable width) + sticky sidebar on large screens. */
export function ContentLayout({ children, sidebar }: { children: ReactNode; sidebar?: ReactNode }) {
  return (
    <div className="container-page grid gap-12 py-[clamp(2.5rem,2rem+3vw,5rem)] lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-16">
      <div className="flex min-w-0 flex-col gap-14">{children}</div>
      {sidebar ? (
        <aside className="min-w-0">
          <div className="flex flex-col gap-6 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
            {sidebar}
          </div>
        </aside>
      ) : null}
    </div>
  );
}
