import type { Metadata } from 'next';
import Link from 'next/link';
import { QuickSearchForm } from '@/components/search/quick-search-form';
import { Icon, type IconName } from '@/components/ui/icon';
import { ROUTES, routeLabel, urls } from '@/lib/catalog';

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
};

const SECTIONS: { label: string; href: string; icon: IconName }[] = [
  { label: 'Flight routes', href: urls.flights(), icon: 'plane' },
  { label: 'Flight deals', href: urls.deals(), icon: 'tag' },
  { label: 'Destinations', href: urls.destinations(), icon: 'globe' },
  { label: 'Airports', href: urls.airports(), icon: 'building' },
  { label: 'Travel guides', href: urls.guides(), icon: 'book-open' },
  { label: 'Contact us', href: urls.contact(), icon: 'headset' },
];

export default function NotFound() {
  return (
    <div className="w-full bg-bg-subtle">
      <div className="container-page grid gap-10 py-[clamp(2.5rem,2rem+4vw,6rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-start">
        <div>
          <p className="text-sm font-semibold text-primary">Error 404</p>
          <h1 className="mt-2 text-h1">We couldn&apos;t find that page</h1>
          <p className="mt-4 max-w-xl text-lead text-fg-muted">
            The link may be out of date or the page may have moved. Search for flights, or pick up
            from one of our popular routes.
          </p>

          <h2 className="mt-10 text-h3">Popular routes</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {ROUTES.slice(0, 8).map((r) => (
              <li key={r.slug}>
                <Link
                  href={urls.route(r.slug)}
                  className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 hover:border-primary/40"
                >
                  <span className="font-medium">{routeLabel(r)}</span>
                  <span className="font-mono text-xs text-fg-subtle">
                    {r.fromIata}–{r.toIata}
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <h2 className="mt-10 text-h3">Explore the site</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {SECTIONS.map((s) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-semibold hover:border-primary hover:text-primary"
                >
                  <Icon name={s.icon} size={16} /> {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <QuickSearchForm id="not-found-search" />
      </div>
    </div>
  );
}
