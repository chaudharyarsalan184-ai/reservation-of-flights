import { cn } from '@/lib/cn';
import { formatCheckedDate, formatPrice } from '@/lib/format';

/**
 * Price display. Prices must come from the API: never hardcode one.
 * `checkedAt` is required for any price that is not live, and renders
 * "Prices last checked on <date>" next to it.
 */
export function Price({
  amount,
  currency,
  prefix,
  suffix,
  checkedAt,
  size = 'md',
  className,
}: {
  amount: number;
  currency?: string;
  prefix?: string;
  suffix?: string;
  checkedAt?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  return (
    <span className={cn('inline-flex flex-col', className)}>
      <span className="flex items-baseline gap-1.5">
        {prefix ? <span className="text-sm text-fg-muted">{prefix}</span> : null}
        <span
          className={cn(
            'font-display font-extrabold tracking-tight text-fg tabular-nums',
            size === 'sm' && 'text-lg',
            size === 'md' && 'text-2xl',
            size === 'lg' && 'text-[clamp(1.75rem,1.5rem+1vw,2.25rem)]',
          )}
        >
          {formatPrice(amount, currency)}
        </span>
        {suffix ? <span className="text-sm text-fg-muted">{suffix}</span> : null}
      </span>
      {checkedAt ? (
        <span className="mt-0.5 text-xs text-fg-subtle">
          Prices last checked on <time dateTime={checkedAt}>{formatCheckedDate(checkedAt)}</time>
        </span>
      ) : null}
    </span>
  );
}
