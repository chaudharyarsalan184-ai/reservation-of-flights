import Link from 'next/link';
import type { ComponentProps } from 'react';
import { clsx } from 'clsx';

/**
 * Buttons. Every size meets the 44px minimum touch target.
 *  - cta:       coral, booking actions only ("Search flights", "Book", "Request callback")
 *  - primary:   sky blue, main non-booking action
 *  - secondary: outlined
 *  - ghost:     text-only, for toolbars
 *  - inverse:   white on navy bands/hero images
 */
export type ButtonVariant = 'cta' | 'primary' | 'secondary' | 'ghost' | 'inverse';
export type ButtonSize = 'sm' | 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] font-semibold ' +
  'transition-[background-color,color,box-shadow,transform] duration-200 ease-[var(--ease-out-soft)] ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ' +
  'disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 ' +
  'active:translate-y-px select-none';

const variants: Record<ButtonVariant, string> = {
  cta: 'bg-cta text-cta-fg shadow-[0_6px_16px_-6px_rgb(214_58_26/0.55)] hover:bg-cta-hover',
  primary:
    'bg-primary text-primary-fg shadow-[0_6px_16px_-6px_rgb(30_107_255/0.5)] hover:bg-primary-hover',
  secondary:
    'border border-border-strong bg-surface text-fg hover:border-primary hover:text-primary',
  ghost: 'text-fg hover:bg-bg-muted',
  inverse: 'bg-white text-navy-900 hover:bg-sky-50',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-11 px-4 text-sm',
  md: 'min-h-12 px-5 text-[0.9375rem]',
  lg: 'min-h-14 px-7 text-base',
};

export function buttonClasses(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className?: string,
) {
  // clsx, not tailwind-merge: buttons are used in client components, and twMerge would add
  // ~8 KB gzip to every page. Extra classes must not conflict with the base/variant classes
  // (e.g. to hide a button responsively, wrap it instead of passing `hidden`).
  return clsx(base, variants[variant], sizes[size], className);
}

interface Variants {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant,
  size,
  className,
  type = 'button',
  ...props
}: ComponentProps<'button'> & Variants) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & Variants) {
  return <Link className={buttonClasses(variant, size, className)} {...props} />;
}
