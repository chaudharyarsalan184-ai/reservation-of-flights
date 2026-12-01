import Link from 'next/link';
import { Card, CardGrid } from '@/components/ui/primitives';
import { getCountry, urls } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import type { City } from '@content/catalog';
import { CityVisual } from './city-visual';

/** Grid of city cards (image or placeholder, name, country, one-line summary). */
export function CityCards({ cities }: { cities: readonly City[] }) {
  return (
    <CardGrid preset="cards" className="mt-6">
      {cities.map((city, i) => {
        const c = content.city(city.slug);
        return (
          <li key={city.slug}>
            <Card interactive className="relative flex h-full flex-col overflow-hidden">
              <CityVisual
                image={content.city(city.slug)?.image}
                label={city.name}
                index={i}
                className="aspect-[16/10]"
                sizes="(min-width: 2560px) 400px, (min-width: 1920px) 340px, (min-width: 1280px) 300px, (min-width: 640px) 45vw, 92vw"
              />
              <div className="flex flex-1 flex-col p-5">
                <p className="text-sm text-fg-muted">{getCountry(city.country)?.name}</p>
                <Link
                  href={urls.city(city.slug)}
                  className="mt-0.5 font-display text-lg font-bold after:absolute after:inset-0 hover:text-primary"
                >
                  {city.name}
                </Link>
                {c ? <p className="mt-2 line-clamp-3 text-sm text-fg-muted">{c.summary}</p> : null}
              </div>
            </Card>
          </li>
        );
      })}
    </CardGrid>
  );
}
