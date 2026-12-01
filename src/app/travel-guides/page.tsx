import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/content/blocks';
import { Badge, Card, CardGrid } from '@/components/ui/primitives';
import { urls } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import { pageMetadata } from '@/lib/seo/metadata';
import { TOPIC_LABELS } from '@/lib/content/topics';

export const metadata: Metadata = pageMetadata({
  title: 'Travel Guides: Flight Booking Tips & Advice',
  description:
    'Practical travel guides: how to find cheap flights, when to book, entry requirements for US travelers, long-haul flight tips and airport guides.',
  path: urls.guides(),
});

export default function GuidesHubPage() {
  const guides = content.guides();
  return (
    <>
      <PageHero
        tone="subtle"
        crumbs={[
          { label: 'Home', href: urls.home() },
          { label: 'Travel guides', href: urls.guides() },
        ]}
        title="Travel guides"
        summary="Practical, regularly updated advice for US travelers: how to find cheaper flights, when to book international trips, what documents you need for popular destinations, how to cope with long-haul flights and how to get through busy airports. Every guide cites official sources where rules apply."
      />
      <div className="container-wide py-[clamp(2.5rem,2rem+3vw,5rem)]">
        <CardGrid preset="feature">
          {guides.map((g) => (
            <li key={g.slug}>
              <Card interactive className="relative flex h-full flex-col p-6">
                <Badge tone="primary" className="self-start">
                  {TOPIC_LABELS[g.topic]}
                </Badge>
                <Link
                  href={urls.guide(g.slug)}
                  className="mt-3 font-display text-xl font-bold after:absolute after:inset-0 hover:text-primary"
                >
                  {g.title}
                </Link>
                <p className="mt-2 flex-1 text-[0.9375rem] text-fg-muted">{g.description}</p>
                <p className="mt-4 text-sm text-fg-subtle">
                  Updated{' '}
                  <time dateTime={g.updated}>
                    {new Date(`${g.updated}T12:00:00Z`).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      timeZone: 'UTC',
                    })}
                  </time>
                </p>
              </Card>
            </li>
          ))}
        </CardGrid>
      </div>
    </>
  );
}
