import Link from 'next/link';
import { CityVisual } from '@/components/content/city-visual';
import { Icon } from '@/components/ui/icon';
import { DEAL_CATEGORIES, urls } from '@/lib/catalog';
import { content } from '@/lib/content/load.server';

/** Which destination photo illustrates each deal category (reuses the city hero photos). */
const PHOTO_FROM_CITY: Record<string, string> = {
  'last-minute-flights': 'las-vegas',
  'international-flights': 'paris',
  'domestic-flights': 'chicago',
  'family-vacations': 'orlando',
  'business-class': 'dubai',
  'student-flights': 'barcelona',
};

/** "Explore by trip style": photo tiles linking to the deal categories (home page). */
export function TripStyles() {
  return (
    <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {DEAL_CATEGORIES.map((cat, i) => {
        const city = PHOTO_FROM_CITY[cat.slug];
        return (
          <li
            key={cat.slug}
            className="group relative isolate flex aspect-[16/10] overflow-hidden rounded-[var(--radius-card)] bg-navy-800 shadow-card sm:aspect-[4/3] xl:aspect-[16/10]"
          >
            <CityVisual
              image={city ? content.city(city)?.image : null}
              label={cat.name}
              index={i + 1}
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="absolute inset-0 -z-10 transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
            />
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950/90 via-navy-950/35 to-navy-950/5"
            />
            <div className="mt-auto flex w-full items-end justify-between gap-4 p-5 text-white lg:p-6">
              <div>
                <span className="mb-3 grid size-11 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/30 backdrop-blur-sm">
                  <Icon name={cat.icon} size={22} />
                </span>
                <Link
                  href={urls.dealCategory(cat.slug)}
                  className="font-display text-xl font-extrabold text-white after:absolute after:inset-0 after:rounded-[inherit] focus-visible:outline-none focus-visible:after:ring-4 focus-visible:after:ring-sky-300 sm:text-2xl"
                >
                  {cat.name}
                </Link>
                <p className="mt-1 text-[0.9375rem] text-white/85">{cat.short}</p>
              </div>
              <span
                aria-hidden
                className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/30 transition-colors group-hover:bg-white group-hover:text-navy-900"
              >
                <Icon name="arrow-right" size={18} />
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
