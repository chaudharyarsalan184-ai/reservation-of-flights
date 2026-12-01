'use client';

import * as NavigationMenu from '@radix-ui/react-navigation-menu';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { clsx as cn } from 'clsx';
import type { MegaMenu, NavLink, NavTile } from '@/lib/nav.server';

/**
 * Desktop mega-menu (>=1024px). Radix NavigationMenu gives hover + click + full keyboard
 * support (arrow keys between triggers, Tab into panels, Escape to close).
 * Panels are force-mounted and hidden with CSS when closed, so every menu link is in the
 * server-rendered HTML for crawlers.
 */

const triggerClasses =
  'group inline-flex min-h-11 items-center gap-1 rounded-full px-2.5 text-[0.9375rem] font-semibold whitespace-nowrap text-fg ' +
  'transition-colors hover:bg-bg-muted data-[state=open]:bg-primary-soft data-[state=open]:text-primary ' +
  'xl:px-4';

function MenuLink({ link, dense }: { link: NavLink; dense?: boolean }) {
  return (
    <NavigationMenu.Link asChild>
      <Link
        href={link.href}
        className={cn(
          'group/link -mx-2 flex items-center justify-between gap-3 rounded-lg px-2 text-[0.9375rem] text-fg',
          'transition-colors hover:bg-bg-subtle hover:text-primary focus-visible:bg-bg-subtle',
          dense ? 'min-h-10' : 'min-h-11',
        )}
      >
        <span className="min-w-0 py-1.5 leading-snug">{link.label}</span>
        {link.meta ? (
          <span className="shrink-0 font-mono text-xs font-medium text-fg-subtle group-hover/link:text-primary">
            {link.meta}
          </span>
        ) : null}
      </Link>
    </NavigationMenu.Link>
  );
}

function HubLink({ link }: { link: NavLink }) {
  return (
    <NavigationMenu.Link asChild>
      <Link
        href={link.href}
        className="group/hub inline-flex min-h-11 items-center gap-1.5 rounded-full px-1 font-semibold text-link hover:underline hover:underline-offset-4"
      >
        {link.label}
        <Icon
          name="arrow-right"
          size={16}
          className="transition-transform group-hover/hub:translate-x-0.5"
        />
      </Link>
    </NavigationMenu.Link>
  );
}

const PLACEHOLDER_GRADIENTS = [
  'from-sky-400 to-navy-700',
  'from-coral-400 to-navy-800',
  'from-sky-300 to-sky-700',
  'from-navy-400 to-navy-900',
];

function DestinationTile({ tile, index }: { tile: NavTile; index: number }) {
  return (
    <NavigationMenu.Link asChild>
      <Link
        href={tile.href}
        className="group/tile relative block aspect-[4/3] overflow-hidden rounded-2xl bg-navy-800 focus-visible:outline-offset-4"
      >
        {tile.image ? (
          <Image
            src={tile.image.src}
            alt={tile.image.alt}
            fill
            placeholder="blur"
            blurDataURL={tile.image.blurDataURL}
            sizes="(min-width: 1920px) 260px, (min-width: 1280px) 200px, 170px"
            className="object-cover transition-transform duration-500 group-hover/tile:scale-105"
          />
        ) : (
          // Placeholder until the destination photo is supplied (Phase 6).
          <div
            aria-hidden
            className={cn(
              'absolute inset-0 bg-gradient-to-br transition-transform duration-500 group-hover/tile:scale-105',
              PLACEHOLDER_GRADIENTS[index % PLACEHOLDER_GRADIENTS.length],
            )}
          />
        )}
        <span
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/10 to-transparent"
        />
        <span className="absolute inset-x-0 bottom-0 p-3">
          <span className="block font-display text-base font-bold text-white">{tile.label}</span>
          <span className="block text-xs text-navy-100">{tile.meta}</span>
        </span>
      </Link>
    </NavigationMenu.Link>
  );
}

function PanelHeader({ menu }: { menu: MegaMenu }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-6 border-b border-border pb-4">
      <div>
        <p className="font-display text-xl font-bold">{menu.label}</p>
        {menu.hub.description ? (
          <p className="text-sm text-fg-muted">{menu.hub.description}</p>
        ) : null}
      </div>
      <HubLink link={menu.hub} />
    </div>
  );
}

function ColumnsPanel({ menu }: { menu: MegaMenu }) {
  const cols = menu.groups.length;
  return (
    <>
      <div
        className={cn(
          'grid gap-x-10 gap-y-6',
          cols >= 5 ? 'grid-cols-3 xl:grid-cols-5' : 'grid-cols-4',
        )}
      >
        {menu.groups.map((g) => (
          <div key={g.title} className="min-w-0">
            <p className="mb-2 text-xs font-bold tracking-wider text-fg-subtle uppercase">
              {g.title}
            </p>
            <ul>
              {g.links.map((l) => (
                <li key={l.href}>
                  <MenuLink link={l} dense />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {menu.footerLinks?.length ? (
        <div className="mt-6 flex flex-wrap gap-x-6 border-t border-border pt-4">
          {menu.footerLinks.map((l) => (
            <HubLink key={l.href} link={l} />
          ))}
        </div>
      ) : null}
    </>
  );
}

function DestinationsPanel({ menu }: { menu: MegaMenu }) {
  const group = menu.groups[0];
  return (
    <div className="grid grid-cols-[220px_1fr] gap-10 xl:grid-cols-[260px_1fr]">
      <div>
        <p className="mb-2 text-xs font-bold tracking-wider text-fg-subtle uppercase">
          {group?.title}
        </p>
        <ul>
          {group?.links.map((l) => (
            <li key={l.href}>
              <NavigationMenu.Link asChild>
                <Link
                  href={l.href}
                  className="-mx-2 flex min-h-11 items-center gap-3 rounded-lg px-2 font-medium hover:bg-bg-subtle hover:text-primary"
                >
                  <Icon name="globe" size={18} className="text-primary" />
                  {l.label}
                </Link>
              </NavigationMenu.Link>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="mb-3 text-xs font-bold tracking-wider text-fg-subtle uppercase">
          Featured cities
        </p>
        <ul className="grid grid-cols-4 gap-4 3xl:grid-cols-8">
          {menu.tiles?.map((t, i) => (
            <li key={t.href}>
              <DestinationTile tile={t} index={i} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function DealsPanel({ menu }: { menu: MegaMenu }) {
  const links = menu.groups[0]?.links ?? [];
  return (
    <div className="grid grid-cols-[1fr_300px] gap-8 xl:grid-cols-[1fr_340px]">
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        {links.map((l) => (
          <li key={l.href}>
            <NavigationMenu.Link asChild>
              <Link
                href={l.href}
                className="group/deal flex h-full gap-3 rounded-2xl border border-border p-4 transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-card"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-coral-50 text-coral-700">
                  <Icon name={l.icon ?? 'tag'} size={20} />
                </span>
                <span>
                  <span className="block font-semibold group-hover/deal:text-primary">
                    {l.label}
                  </span>
                  {l.description ? (
                    <span className="mt-0.5 block text-sm text-fg-muted">{l.description}</span>
                  ) : null}
                </span>
              </Link>
            </NavigationMenu.Link>
          </li>
        ))}
      </ul>
      <div className="relative overflow-hidden rounded-2xl bg-band p-6 text-band-fg">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_80%_at_100%_0%,rgb(30_107_255/0.5),transparent_60%)]"
        />
        <div className="relative">
          <Icon name="tag" size={24} className="text-coral-300" />
          <p className="mt-3 font-display text-lg font-bold text-white">
            Fares checked against live prices
          </p>
          <p className="mt-1 text-sm text-navy-100">
            Every deal links straight to live search results with your dates and route filled in.
          </p>
          <NavigationMenu.Link asChild>
            <Link
              href={menu.hub.href}
              className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-semibold text-white underline-offset-4 hover:underline"
            >
              {menu.hub.label} <Icon name="arrow-right" size={16} />
            </Link>
          </NavigationMenu.Link>
        </div>
      </div>
    </div>
  );
}

export function DesktopNav({ menus, topLinks }: { menus: MegaMenu[]; topLinks: NavLink[] }) {
  const [value, setValue] = useState('');
  const triggers = useRef(new Map<string, HTMLButtonElement>());

  // Panels stay mounted (hidden with CSS), so restore focus to the trigger ourselves
  // when Escape closes a panel while focus is inside it.
  const returnFocus = (id: string) =>
    requestAnimationFrame(() => triggers.current.get(id)?.focus());

  return (
    <>
      <NavigationMenu.Root
        value={value}
        onValueChange={setValue}
        delayDuration={60}
        aria-label="Main"
        className="hidden lg:block"
      >
        <NavigationMenu.List className="flex items-center gap-0.5">
          {menus.map((menu) => (
            <NavigationMenu.Item key={menu.id} value={menu.id}>
              <NavigationMenu.Trigger
                className={triggerClasses}
                ref={(el) => {
                  if (el) triggers.current.set(menu.id, el);
                }}
              >
                {menu.label}
                <Icon
                  name="chevron-down"
                  size={16}
                  className="text-fg-subtle transition-transform duration-200 group-data-[state=open]:rotate-180 group-data-[state=open]:text-primary"
                />
              </NavigationMenu.Trigger>
              <NavigationMenu.Content
                forceMount
                // Radix routes Escape to the top-most layer (the last panel), not necessarily
                // the open one, so return focus to whichever menu is currently open.
                onEscapeKeyDown={() => {
                  if (value) returnFocus(value);
                }}
                className="fixed inset-x-0 top-[var(--header-h)] z-40 max-h-[calc(100dvh-var(--header-h))] overflow-y-auto border-t border-border bg-surface shadow-raised data-[state=closed]:hidden data-[state=open]:animate-menu-in"
              >
                <div className="container-page py-7">
                  <PanelHeader menu={menu} />
                  {menu.id === 'destinations' ? (
                    <DestinationsPanel menu={menu} />
                  ) : menu.id === 'deals' ? (
                    <DealsPanel menu={menu} />
                  ) : (
                    <ColumnsPanel menu={menu} />
                  )}
                </div>
              </NavigationMenu.Content>
            </NavigationMenu.Item>
          ))}
          {topLinks.map((l) => (
            <NavigationMenu.Item key={l.href}>
              <NavigationMenu.Link asChild>
                <Link href={l.href} className={triggerClasses}>
                  {l.label}
                </Link>
              </NavigationMenu.Link>
            </NavigationMenu.Item>
          ))}
        </NavigationMenu.List>
      </NavigationMenu.Root>
      {/* Dim the page behind an open panel; clicking it closes the menu. */}
      <div
        aria-hidden
        onPointerDown={() => setValue('')}
        className={cn(
          'fixed inset-x-0 top-[var(--header-h)] bottom-0 z-30 hidden bg-navy-950/30 transition-opacity duration-200 lg:block',
          value ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />
    </>
  );
}
