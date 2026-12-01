'use client';

import { useState } from 'react';
import { Icon } from '@/components/ui/icon';

/**
 * Click-to-load map. The OpenStreetMap embed pulls ~300 KB of third-party script, and Chrome starts
 * loading lazy iframes well before they are visible, so the iframe is only created on request.
 */
export function MapFacade({ src, title }: { src: string; title: string }) {
  const [show, setShow] = useState(false);
  if (show) {
    return (
      <iframe
        title={title}
        src={src}
        className="aspect-[16/9] w-full"
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <div className="flex aspect-[16/9] w-full items-center justify-center bg-[radial-gradient(circle_at_center,var(--color-bg)_0,transparent_70%)]">
      <button
        type="button"
        onClick={() => setShow(true)}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-bg px-5 font-semibold text-fg shadow-sm hover:border-fg-muted focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <Icon name="map-pin" size={18} /> Show map
      </button>
    </div>
  );
}
