import Link from 'next/link';
import { useId } from 'react';
import { clsx as cn } from 'clsx';
import { SITE } from '@/lib/site';

/** Brand mark: sky-to-navy tile with a white plane. Original artwork (also used as favicon). */
export function LogoMark({ className }: { className?: string }) {
  const gradientId = `rof-mark-${useId().replace(/:/g, '')}`;
  return (
    <svg
      viewBox="0 0 40 40"
      className={cn('size-9 shrink-0', className)}
      aria-hidden
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3d86ff" />
          <stop offset="1" stopColor="#0b1b33" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill={`url(#${gradientId})`} />
      <path
        d="M7 26.5c6.5 3.6 17.5 3.6 26-3"
        fill="none"
        stroke="#ff7a57"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M28.9 11.1c.9-.9 1-2.2.3-2.8-.7-.7-1.9-.5-2.8.3l-3.3 3.3-9.3-2.6-1.6 1.6 7.6 4.4-3.6 3.6-2.9-.4-1.2 1.2 3.4 1.9 1.9 3.4 1.2-1.2-.4-2.9 3.6-3.6 4.4 7.6 1.6-1.6-2.6-9.3z"
        fill="#fff"
      />
    </svg>
  );
}

export function Logo({
  tone = 'default',
  className,
}: {
  tone?: 'default' | 'inverse';
  className?: string;
}) {
  return (
    <Link
      href="/"
      className={cn('group/logo inline-flex min-h-11 items-center gap-2.5 rounded-lg', className)}
      aria-label={`${SITE.name} home`}
    >
      <LogoMark className="transition-transform duration-300 group-hover/logo:-rotate-6" />
      <span
        className={cn(
          'font-display text-[1.0625rem] leading-none font-extrabold tracking-tight whitespace-nowrap sm:text-lg',
          tone === 'inverse' ? 'text-white' : 'text-navy-900 dark:text-white',
        )}
      >
        Reservation
        <span className={cn('font-semibold', tone === 'inverse' ? 'text-sky-300' : 'text-sky-600')}>
          {' '}
          of{' '}
        </span>
        Flights
      </span>
    </Link>
  );
}
