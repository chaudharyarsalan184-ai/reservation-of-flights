'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Sticky header wrapper. Sets `data-scrolled` once the page scrolls so CSS can shrink
 * the header (see --header-h in globals.css). rAF-throttled, passive listener: no layout
 * thrash and nothing else ships to the client.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      ref.current?.toggleAttribute('data-scrolled', window.scrollY > 8);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header ref={ref} data-site-header className="group/header sticky top-0 z-40 w-full">
      {/* Background on its own layer: a backdrop-filter on <header> itself would become the
          containing block for the fixed mega-menu panels. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 border-b border-transparent bg-bg/90 backdrop-blur-md transition-[border-color,box-shadow] duration-300 group-data-[scrolled]/header:border-border group-data-[scrolled]/header:shadow-[0_8px_24px_-18px_rgb(11_27_51/0.35)]"
      />
      {children}
    </header>
  );
}
