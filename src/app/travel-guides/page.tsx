import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/content/blocks';
import { GuideCover } from '@/components/content/guide-media';
import { Icon } from '@/components/ui/icon';
import { Badge, Card, CardGrid } from '@/components/ui/primitives';
import { urls } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import type { GuideContent } from '@/lib/content/schema';
import { resolveImage } from '@/lib/images.server';
import { pageMetadata } from '@/lib/seo/metadata';
import { TOPIC_LABELS } from '@/lib/content/topics';

export const metadata: Metadata = pageMetadata({
  title: 'Blog: Flight Booking Tips & Travel Advice',
  description:
    'Practical travel guides: how to find cheap flights, when to book, entry requirements for US travelers, long-haul flight tips and airport guides.',
  path: urls.guides(),
});

const fmtDate = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

const readTime = (g: GuideContent) =>
  Math.max(
    3,
    Math.round([g.summary, ...g.sections.map((s) => s.body)].join(' ').split(/\s+/).length / 230),
  );

export default function GuidesHubPage() {
  const guides = [...content.guides()].sort((a, b) => b.updated.localeCompare(a.updated));
  const [featured, ...rest] = guides;
  return (
    <>
      <PageHero
        tone="subtle"
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Blog', href: urls.guides() },
        ]}
        title="Blog"
        summary="Practical, regularly updated advice for US travelers: how to find cheaper flights, when to book international trips, what documents you need for popular destinations, how to cope with long-haul flights and how to get through busy airports. Every guide cites official sources where rules apply."
      />
      <div className="container-wide flex flex-col gap-10 py-[clamp(2rem,1.5rem+3vw,5rem)] md:gap-14">
        {featured ? (
          <Card
            interactive
            className="relative grid overflow-hidden lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
          >
            <div className="relative aspect-[16/10] lg:aspect-auto lg:min-h-[22rem]">
              <GuideCover
                image={resolveImage(featured.image)}
                priority
                sizes="(min-width: 1024px) 55vw, 100vw"
                label={TOPIC_LABELS[featured.topic]}
              />
            </div>
            <div className="flex flex-col p-5 sm:p-7 lg:p-10">
              <div className="flex items-center gap-2">
                <Badge tone="coral">Latest</Badge>
                <Badge tone="primary">{TOPIC_LABELS[featured.topic]}</Badge>
              </div>
              <Link
                href={urls.guide(featured.slug)}
                className="mt-4 font-display text-h2 text-balance after:absolute after:inset-0 hover:text-link"
              >
                {featured.title}
              </Link>
              <p className="mt-3 flex-1 text-[1.0625rem] leading-relaxed text-fg-muted">
                {featured.description}
              </p>
              <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-fg-subtle">
                <span>Updated {fmtDate(featured.updated)}</span>
                <span>{readTime(featured)} min read</span>
                <span className="ml-auto inline-flex items-center gap-1 font-semibold text-link">
                  Read guide <Icon name="arrow-right" size={16} />
                </span>
              </p>
            </div>
          </Card>
        ) : null}

        <CardGrid preset="cards">
          {rest.map((g) => (
            <li key={g.slug}>
              <Card interactive className="relative flex h-full flex-col overflow-hidden">
                <div className="relative aspect-[16/10]">
                  <GuideCover
                    image={resolveImage(g.image)}
                    sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"
                    label={TOPIC_LABELS[g.topic]}
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <Badge tone="primary" className="self-start">
                    {TOPIC_LABELS[g.topic]}
                  </Badge>
                  <Link
                    href={urls.guide(g.slug)}
                    className="mt-3 font-display text-xl leading-snug font-bold text-balance after:absolute after:inset-0 hover:text-link"
                  >
                    {g.title}
                  </Link>
                  <p className="mt-2 flex-1 text-[0.9375rem] leading-relaxed text-fg-muted">
                    {g.description}
                  </p>
                  <p className="mt-4 flex flex-wrap gap-x-4 text-sm text-fg-subtle">
                    <span>Updated {fmtDate(g.updated)}</span>
                    <span>{readTime(g)} min read</span>
                  </p>
                </div>
              </Card>
            </li>
          ))}
        </CardGrid>
      </div>
    </>
  );
}
