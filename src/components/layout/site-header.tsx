import Link from 'next/link';
import { buttonClasses } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { urls } from '@/lib/catalog';
import { getMegaMenus, TOP_LINKS, type NavLink } from '@/lib/nav.server';
import { SITE } from '@/lib/site';
import { DesktopNav } from './desktop-nav';
import { HeaderShell } from './header-shell';
import { Logo } from './logo';
import { MobileNav } from './mobile-nav';

// TODO-OWNER: there is no booking-lookup API yet, so "Manage booking" goes to the contact page.
const MANAGE_BOOKING: NavLink = {
  label: 'Manage booking',
  href: `${urls.contact()}#manage-booking`,
};
const CONTACT: NavLink = { label: 'Contact support', href: urls.contact() };

export function SiteHeader() {
  const menus = getMegaMenus();
  const call = SITE.phone
    ? { href: `tel:${SITE.phone.e164}`, label: `Call ${SITE.phone.display}` }
    : null;

  return (
    <HeaderShell>
      <div className="container-page flex h-[var(--header-h)] items-center justify-between gap-4 transition-[height] duration-300">
        <Logo />
        <DesktopNav menus={menus} topLinks={TOP_LINKS} />
        <div className="flex items-center gap-2">
          <Link
            href={MANAGE_BOOKING.href}
            className="hidden min-h-11 items-center gap-2 rounded-full px-3 text-[0.9375rem] font-semibold text-fg hover:bg-bg-muted lg:inline-flex"
          >
            <Icon name="ticket" size={18} className="text-fg-muted" />
            <span className="lg:sr-only xl:not-sr-only">{MANAGE_BOOKING.label}</span>
          </Link>
          {/* Hidden on phones: the drawer has the same actions. */}
          <div className="hidden sm:block">
            {call ? (
              <a href={call.href} className={buttonClasses('primary', 'sm')}>
                <Icon name="phone" size={18} />
                <span className="hidden xl:inline">{call.label}</span>
                <span className="xl:hidden">Call us</span>
              </a>
            ) : (
              <Link href={CONTACT.href} className={buttonClasses('primary', 'sm')}>
                <Icon name="headset" size={18} />
                Contact us
              </Link>
            )}
          </div>
          <MobileNav
            menus={menus}
            topLinks={TOP_LINKS}
            actions={{ call, manageBooking: MANAGE_BOOKING, contact: CONTACT }}
          />
        </div>
      </div>
    </HeaderShell>
  );
}
