import { cacheLife } from 'next/cache';
import Link from 'next/link';
import { Icon, type IconName } from '@/components/ui/icon';
import { getFooterColumns, LEGAL_LINKS } from '@/lib/nav.server';
import { urls } from '@/lib/catalog';
import { formatUsPhone } from '@/lib/format';
import { SITE } from '@/lib/site';
import { Logo } from './logo';
import { NewsletterForm } from './newsletter-form';

/**
 * Trust points. Only claims that are true of how the site works today.
 * TODO-OWNER: add accreditation badges (e.g. ASTA, IATA/ARC numbers, state seller-of-travel
 * registrations) only once the registration numbers are supplied and verifiable.
 */
const TRUST: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'headset',
    title: 'Real travel agents',
    body: 'A person confirms every booking with you by phone.',
  },
  {
    icon: 'lock',
    title: 'No card details online',
    body: 'We never ask for payment details on this website.',
  },
  {
    icon: 'tag',
    title: 'Clear price breakdown',
    body: 'Base fare, taxes and fees shown before you book.',
  },
  {
    icon: 'shield',
    title: 'Plain-English policies',
    body: 'Refund and privacy policies you can actually read.',
  },
];

async function CopyrightYear() {
  'use cache';
  cacheLife('content');
  return <>{new Date().getFullYear()}</>;
}

export function SiteFooter() {
  const columns = getFooterColumns();

  return (
    <footer className="w-full">
      <section aria-label="Why book with us" className="w-full border-t border-border bg-bg-subtle">
        <ul className="container-page grid gap-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST.map((t) => (
            <li key={t.title} className="flex gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface text-primary shadow-card">
                <Icon name={t.icon} size={22} />
              </span>
              <span>
                <span className="block font-semibold text-fg">{t.title}</span>
                <span className="block text-sm text-fg-muted">{t.body}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="relative w-full overflow-hidden bg-band text-band-fg">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_70%_at_100%_0%,rgb(30_107_255/0.22),transparent_60%)]"
        />
        <div className="relative container-wide pt-14 pb-8 md:pt-16">
          <div className="grid gap-10 xl:grid-cols-[minmax(0,22rem)_1fr] xl:gap-16 3xl:grid-cols-[minmax(0,26rem)_1fr]">
            <div>
              <Logo tone="inverse" />
              <p className="mt-4 max-w-sm text-[0.9375rem] leading-relaxed text-navy-100">
                Compare fares from hundreds of airlines, then book with help from a real travel
                agent who confirms every detail with you.
              </p>
              <ul className="mt-6 grid gap-1 text-[0.9375rem]">
                {SITE.phone ? (
                  <li>
                    <a
                      href={`tel:${SITE.phone.e164}`}
                      className="inline-flex min-h-11 items-center gap-2.5 font-semibold text-white hover:text-sky-300"
                    >
                      <Icon name="phone" size={18} className="text-sky-300" />
                      {formatUsPhone(SITE.phone.e164)}
                    </a>
                  </li>
                ) : null}
                {SITE.email ? (
                  <li>
                    <a
                      href={`mailto:${SITE.email}`}
                      className="inline-flex min-h-11 items-center gap-2.5 text-navy-100 hover:text-white"
                    >
                      <Icon name="mail" size={18} className="text-sky-300" />
                      {SITE.email}
                    </a>
                  </li>
                ) : null}
                <li>
                  <Link
                    href={urls.contact()}
                    className="inline-flex min-h-11 items-center gap-2.5 text-navy-100 hover:text-white"
                  >
                    <Icon name="headset" size={18} className="text-sky-300" />
                    {SITE.supportHours
                      ? `Support: ${SITE.supportHours}`
                      : 'Contact our support team'}
                  </Link>
                </li>
              </ul>
              <div className="mt-8 max-w-sm">
                <NewsletterForm />
              </div>
            </div>

            <nav
              aria-label="Footer"
              className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-5"
            >
              {columns.map((col) => (
                <div key={col.title} className="min-w-0">
                  <h2 className="font-display text-sm font-bold tracking-wider text-white uppercase">
                    {col.title}
                  </h2>
                  <ul className="mt-3">
                    {col.links.map((l) => (
                      <li key={l.href}>
                        <Link
                          href={l.href}
                          className="inline-flex min-h-11 items-center py-1 text-[0.9375rem] text-navy-100 transition-colors hover:text-white sm:min-h-9"
                        >
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </div>

          <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 text-sm text-navy-200 lg:flex-row lg:items-center lg:justify-between">
            <p>
              © <CopyrightYear /> {SITE.name}. Airline names and trademarks belong to their
              respective owners.
            </p>
            <ul className="flex flex-wrap gap-x-5">
              {LEGAL_LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="inline-flex min-h-11 items-center hover:text-white"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
