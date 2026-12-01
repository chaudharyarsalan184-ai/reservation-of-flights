import Link from 'next/link';
import { Suspense } from 'react';
import { CityVisual } from '@/components/content/city-visual';
import { FromPrice } from '@/components/fares/route-fares';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/cn';
import { getCountry, ROUTES, urls } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';
import type { City } from '@content/catalog';

/**
 * Photo mosaic of featured destinations (home page). Layout for 7 cities on large screens:
 * one large tile (2×2), four small tiles, then two wide tiles, filling a 4×3 grid.
 */
const SHAPES = ['col-span-2 lg:row-span-2', '', '', '', '', 'col-span-2', 'col-span-2'] as const;

const SIZES = {
  big: '(min-width: 1024px) 50vw, 100vw',
  wide: '(min-width: 1024px) 50vw, 100vw',
  small: '(min-width: 1024px) 25vw, 50vw',
};

export function DestinationMosaic({ cities }: { cities: readonly City[] }) {
  const list = cities.slice(0, SHAPES.length);
  return (
    <ul className="mt-8 grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[14rem] sm:gap-4 lg:auto-rows-[clamp(13rem,15vw,18rem)] lg:grid-cols-4">
      {list.map((city, i) => {
        const c = content.city(city.slug);
        const big = i === 0;
        const route = ROUTES.find((r) => r.to === city.slug && r.priceTracked);
        return (
          <li
            key={city.slug}
            className={cn(
              'group relative isolate overflow-hidden rounded-[var(--radius-card)] bg-navy-800 shadow-card',
              SHAPES[i],
            )}
          >
            <CityVisual
              image={c?.image}
              label={city.name}
              index={i}
              sizes={big ? SIZES.big : i >= 5 ? SIZES.wide : SIZES.small}
              className="absolute inset-0 -z-10 transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
            />
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950/90 via-navy-950/30 to-navy-950/0"
            />
            <div className="flex h-full flex-col justify-end p-4 text-white sm:p-5 lg:p-6">
              <p className="text-xs font-semibold tracking-[0.14em] text-white/80 uppercase">
                {getCountry(city.country)?.name}
              </p>
              <Link
                href={urls.city(city.slug)}
                className={cn(
                  'mt-1 font-display font-extrabold text-white after:absolute after:inset-0 after:rounded-[inherit] focus-visible:outline-none focus-visible:after:ring-4 focus-visible:after:ring-sky-300',
                  big ? 'text-2xl sm:text-4xl' : 'text-xl sm:text-2xl',
                )}
              >
                {city.name}
              </Link>
              {big && c ? (
                <p className="mt-2 hidden max-w-xl text-[0.9375rem] text-white/85 sm:line-clamp-2">
                  {c.summary}
                </p>
              ) : null}
              <div className="mt-2 flex items-center justify-between gap-3">
                {route ? (
                  <Suspense fallback={<span />}>
                    <FromPrice
                      route={route.slug}
                      className="text-white [&>span:first-child]:text-white/80"
                    />
                  </Suspense>
                ) : (
                  <span />
                )}
                <span
                  aria-hidden
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/30 backdrop-blur-sm transition-colors group-hover:bg-white group-hover:text-navy-900"
                >
                  <Icon name="arrow-right" size={16} />
                </span>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
