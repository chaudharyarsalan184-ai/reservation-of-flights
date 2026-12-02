import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Icon, type IconName } from './icon';

/* ---------------------------------------------------------------- Card */

export function Card({
  className,
  interactive,
  ...props
}: ComponentProps<'div'> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-card)] border border-border bg-surface shadow-card',
        interactive &&
          'transition-[box-shadow,transform,border-color] duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-0.5 hover:border-border-strong hover:shadow-raised',
        className,
      )}
      {...props}
    />
  );
}

/* --------------------------------------------------------------- Badge */

export type BadgeTone =
  'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'coral' | 'inverse';

const badgeTones: Record<BadgeTone, string> = {
  neutral: 'bg-bg-muted text-fg-muted',
  primary: 'bg-primary-soft text-sky-700 dark:text-sky-200',
  success: 'bg-success-50 text-success-700',
  warning: 'bg-warning-50 text-warning-600',
  danger: 'bg-danger-50 text-danger-700',
  coral: 'bg-coral-50 text-coral-700',
  inverse: 'bg-white/15 text-white backdrop-blur',
};

export function Badge({
  tone = 'neutral',
  icon,
  className,
  children,
  ...props
}: ComponentProps<'span'> & { tone?: BadgeTone; icon?: IconName }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs leading-none font-semibold whitespace-nowrap',
        badgeTones[tone],
        className,
      )}
      {...props}
    >
      {icon ? <Icon name={icon} size={14} /> : null}
      {children}
    </span>
  );
}

/* ------------------------------------------------------------- Section */

type SectionTone = 'default' | 'subtle' | 'band';

const sectionTones: Record<SectionTone, string> = {
  default: 'bg-bg',
  subtle: 'bg-bg-subtle',
  band: 'bg-band text-band-fg [&_h2]:text-white [&_h3]:text-white',
};

/**
 * Full-bleed section: the background always spans 100% of the viewport;
 * only the inner container is constrained.
 */
export function Section({
  tone = 'default',
  width = 'page',
  className,
  innerClassName,
  children,
  ...props
}: ComponentProps<'section'> & {
  tone?: SectionTone;
  width?: 'page' | 'wide' | 'prose';
  innerClassName?: string;
}) {
  const container =
    width === 'wide' ? 'container-wide' : width === 'prose' ? 'container-prose' : 'container-page';
  return (
    <section className={cn('w-full section-y', sectionTones[tone], className)} {...props}>
      <div className={cn(container, innerClassName)}>{children}</div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  as: Heading = 'h2',
  align = 'left',
  id,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  as?: 'h1' | 'h2' | 'h3';
  align?: 'left' | 'center';
  id?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mb-8 flex flex-col gap-4 md:mb-10',
        align === 'center'
          ? 'items-center text-center'
          : 'md:flex-row md:items-end md:justify-between',
        className,
      )}
    >
      <div className={cn('max-w-3xl', align === 'center' && 'mx-auto')}>
        {eyebrow ? (
          <p className="mb-2 text-sm font-semibold tracking-wide text-link uppercase">{eyebrow}</p>
        ) : null}
        <Heading id={id} className={Heading === 'h1' ? 'text-h1' : 'text-h2'}>
          {title}
        </Heading>
        {description ? <p className="mt-3 text-lead text-fg-muted">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------- Callout */

type CalloutTone = 'info' | 'success' | 'warning' | 'danger';

const calloutTones: Record<CalloutTone, { box: string; icon: IconName }> = {
  info: {
    box: 'border-sky-200 bg-sky-50 text-navy-800 dark:border-sky-800 dark:bg-sky-900/30 dark:text-sky-100',
    icon: 'info',
  },
  success: { box: 'border-success-600/30 bg-success-50 text-success-700', icon: 'check-circle' },
  warning: { box: 'border-warning-600/30 bg-warning-50 text-warning-600', icon: 'alert' },
  danger: { box: 'border-danger-600/30 bg-danger-50 text-danger-700', icon: 'alert' },
};

export function Callout({
  tone = 'info',
  title,
  children,
  className,
}: {
  tone?: CalloutTone;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const t = calloutTones[tone];
  return (
    <div className={cn('flex gap-3 rounded-2xl border p-4 text-[0.9375rem]', t.box, className)}>
      <Icon name={t.icon} size={20} className="mt-0.5 shrink-0" />
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={cn(title && 'mt-1', 'leading-relaxed')}>{children}</div> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ FactList */

export interface Fact {
  label: string;
  value: ReactNode;
  /** Shown as a small "Estimate" marker next to the value. */
  estimate?: boolean;
  icon?: IconName;
}

/**
 * Key facts as a definition list: easy for people to scan and for search/AI engines
 * to extract. Used for route, airport and destination fact boxes.
 */
export function FactList({
  facts,
  columns = 2,
  className,
}: {
  facts: Fact[];
  columns?: 1 | 2 | 3;
  className?: string;
}) {
  return (
    <dl
      className={cn(
        'grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-border bg-border',
        columns >= 2 && 'sm:grid-cols-2',
        columns === 3 && 'xl:grid-cols-3',
        className,
      )}
    >
      {facts.map((f) => (
        // dt/dd must be direct children of the group <div> (WCAG / HTML validity), so the
        // decorative icon lives inside the <dt>.
        <div
          key={f.label}
          className={cn('relative min-w-0 bg-surface p-4 md:p-5', f.icon && 'pl-12 md:pl-13')}
        >
          <dt className="text-sm text-fg-muted">
            {f.icon ? (
              <Icon
                name={f.icon}
                size={20}
                className="absolute top-4.5 left-4 text-link md:top-5.5 md:left-5"
              />
            ) : null}
            {f.label}
          </dt>
          <dd className="mt-0.5 min-w-0 font-semibold text-fg">
            {f.value}
            {f.estimate ? (
              <span className="ml-2 align-middle text-xs font-medium text-fg-subtle">
                (estimate)
              </span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* ------------------------------------------------------------ Skeleton */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-lg', className)} aria-hidden />;
}

/* --------------------------------------------------------- VisuallyHidden */

export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className="sr-only">{children}</span>;
}

/* ------------------------------------------------------------ CardGrid */

const gridPresets = {
  /** Deal and destination cards: 1 → 2 → 3 → 4 → 5 (1920px) → 6 (2560px) */
  cards: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-5 4xl:grid-cols-6',
  /** Larger feature cards: 1 → 2 → 3 → 4 (1920px) */
  feature: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4',
  /** Compact link tiles (routes, airports): 1 → 2 → 3 → 4 → 6 */
  compact: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-6',
} as const;

// Below sm: a horizontal scroll-snap row that bleeds to the screen edges (matches container-page gutter).
const mobileScroll =
  'max-sm:grid-cols-none max-sm:grid-flow-col max-sm:auto-cols-[82%] max-sm:overflow-x-auto max-sm:snap-x max-sm:snap-mandatory max-sm:-mx-[clamp(1rem,4vw,2.5rem)] max-sm:px-[clamp(1rem,4vw,2.5rem)] max-sm:scroll-px-[clamp(1rem,4vw,2.5rem)] max-sm:pb-3 max-sm:[scrollbar-width:none] max-sm:[&>li]:snap-start';

/** Responsive grid that adds columns on wide screens instead of leaving empty space. */
export function CardGrid({
  preset = 'cards',
  as: Tag = 'ul',
  scrollOnMobile,
  className,
  children,
}: {
  preset?: keyof typeof gridPresets;
  as?: 'ul' | 'div' | 'ol';
  /** On phones, show one swipeable row (with the next card peeking) instead of a long stack. */
  scrollOnMobile?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag
      className={cn(
        'grid gap-4 md:gap-5 3xl:gap-6',
        gridPresets[preset],
        scrollOnMobile && mobileScroll,
        className,
      )}
    >
      {children}
    </Tag>
  );
}
