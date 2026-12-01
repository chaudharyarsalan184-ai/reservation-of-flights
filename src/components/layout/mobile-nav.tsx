'use client';

import * as Accordion from '@radix-ui/react-accordion';
import * as Dialog from '@radix-ui/react-dialog';
import Link from 'next/link';
import { useState } from 'react';
import { buttonClasses } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import type { MegaMenu, NavLink } from '@/lib/nav.server';
import { LogoMark } from './logo';

/**
 * Mobile/tablet navigation (<1024px): slide-in drawer with accordion sections,
 * a search shortcut and contact actions. Every row is at least 44px tall.
 */
export function MobileNav({
  menus,
  topLinks,
  actions,
}: {
  menus: MegaMenu[];
  topLinks: NavLink[];
  actions: {
    call: { href: string; label: string } | null;
    manageBooking: NavLink;
    contact: NavLink;
  };
}) {
  const [open, setOpen] = useState(false);
  // Every link closes the drawer explicitly (also covers same-page hash links).
  const close = () => setOpen(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        className="-mr-2 grid size-11 place-items-center rounded-full text-fg hover:bg-bg-muted lg:hidden"
        aria-label="Open menu"
      >
        <Icon name="menu" size={24} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-navy-950/50 backdrop-blur-[2px] data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <Dialog.Content
          className="fixed inset-y-0 right-0 z-50 flex w-[min(26rem,100vw)] flex-col bg-surface shadow-raised outline-none data-[state=closed]:animate-drawer-out data-[state=open]:animate-drawer-in"
          aria-describedby={undefined}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
            <Dialog.Title className="flex items-center gap-2 font-display text-lg font-bold">
              <LogoMark className="size-8" />
              Menu
            </Dialog.Title>
            <Dialog.Close
              className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-bg-muted"
              aria-label="Close menu"
            >
              <Icon name="x" size={22} />
            </Dialog.Close>
          </div>

          <nav aria-label="Main" className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
            <Link
              href="/#flight-search"
              onClick={close}
              className={buttonClasses('cta', 'md', 'mt-4 w-full')}
            >
              <Icon name="search" /> Search flights
            </Link>

            <Accordion.Root type="single" collapsible className="mt-3">
              {menus.map((menu) => (
                <Accordion.Item key={menu.id} value={menu.id} className="border-b border-border">
                  <Accordion.Header>
                    <Accordion.Trigger className="group flex min-h-14 w-full items-center justify-between text-left font-display text-[1.0625rem] font-bold">
                      {menu.label}
                      <Icon
                        name="chevron-down"
                        size={20}
                        className="text-fg-subtle transition-transform duration-200 group-data-[state=open]:rotate-180"
                      />
                    </Accordion.Trigger>
                  </Accordion.Header>
                  <Accordion.Content className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                    <div className="pb-4">
                      {menu.groups.map((g) => (
                        <div key={g.title} className="mt-2">
                          <p className="py-2 text-xs font-bold tracking-wider text-fg-subtle uppercase">
                            {g.title}
                          </p>
                          <ul>
                            {g.links.map((l) => (
                              <li key={l.href}>
                                <Link
                                  href={l.href}
                                  onClick={close}
                                  className="-mx-2 flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 hover:bg-bg-subtle"
                                >
                                  <span className="flex items-center gap-2.5">
                                    {l.icon ? (
                                      <Icon name={l.icon} size={18} className="text-primary" />
                                    ) : null}
                                    {l.label}
                                  </span>
                                  {l.meta ? (
                                    <span className="font-mono text-xs text-fg-subtle">
                                      {l.meta}
                                    </span>
                                  ) : null}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      {menu.tiles?.length ? (
                        <div className="mt-2">
                          <p className="py-2 text-xs font-bold tracking-wider text-fg-subtle uppercase">
                            Featured cities
                          </p>
                          <ul className="grid grid-cols-2 gap-x-3">
                            {menu.tiles.map((t) => (
                              <li key={t.href}>
                                <Link
                                  href={t.href}
                                  onClick={close}
                                  className="-mx-2 flex min-h-11 items-center rounded-lg px-2 hover:bg-bg-subtle"
                                >
                                  {t.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      <Link
                        href={menu.hub.href}
                        onClick={close}
                        className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-semibold text-link"
                      >
                        {menu.hub.label} <Icon name="arrow-right" size={16} />
                      </Link>
                    </div>
                  </Accordion.Content>
                </Accordion.Item>
              ))}
            </Accordion.Root>

            <ul className="border-b border-border">
              {topLinks.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={close}
                    className="flex min-h-14 items-center font-display text-[1.0625rem] font-bold"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-6 grid gap-3">
              {actions.call ? (
                <a href={actions.call.href} className={buttonClasses('primary', 'md', 'w-full')}>
                  <Icon name="phone" /> {actions.call.label}
                </a>
              ) : null}
              <Link
                href={actions.manageBooking.href}
                onClick={close}
                className={buttonClasses('secondary', 'md', 'w-full')}
              >
                <Icon name="ticket" /> {actions.manageBooking.label}
              </Link>
              <Link
                href={actions.contact.href}
                onClick={close}
                className={buttonClasses('ghost', 'md', 'w-full')}
              >
                <Icon name="headset" /> {actions.contact.label}
              </Link>
            </div>
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
