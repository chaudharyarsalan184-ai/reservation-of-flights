'use client';

import { clsx } from 'clsx';
import { useId, useState, type ReactNode } from 'react';
import { Icon } from '@/components/ui/icon';

/**
 * On phones and tablets the search form starts collapsed behind a "Change search" button so
 * results are visible straight away; on large screens it is always shown.
 */
export function CollapsibleSearch({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-4 font-semibold text-white hover:bg-white/20 lg:hidden"
      >
        <Icon name="search" size={18} />
        {open ? 'Hide search' : 'Change search'}
        <Icon
          name="chevron-down"
          size={16}
          className={clsx('transition-transform', open && 'rotate-180')}
        />
      </button>
      <div id={id} className={clsx('lg:block', open ? 'block' : 'hidden')}>
        {children}
      </div>
    </>
  );
}
