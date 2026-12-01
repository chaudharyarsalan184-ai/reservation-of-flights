import { SITE } from './site';

const priceFormatters = new Map<string, Intl.NumberFormat>();

/** "$1,234" (whole dollars by default; pass decimals for price breakdowns). */
export function formatPrice(
  amount: number,
  currency: string = SITE.currency,
  decimals = 0,
): string {
  const key = `${currency}:${decimals}`;
  let f = priceFormatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(SITE.locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    priceFormatters.set(key, f);
  }
  return f.format(amount);
}

/** 410 -> "6h 50m"; 60 -> "1h"; 45 -> "45m" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/**
 * Formats an offset-less LOCAL time ("2027-01-20T23:20") without timezone conversion.
 * Parsed as UTC and formatted in UTC so the wall-clock value is preserved for every viewer.
 */
export function formatLocalTime(localIso: string): string {
  return new Date(`${localIso}:00Z`).toLocaleTimeString(SITE.locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  });
}

/** "2027-01-20" or "2027-01-20T23:20" -> "Wed, Jan 20" (no timezone shift). */
export function formatLocalDate(localIsoOrDate: string, opts?: Intl.DateTimeFormatOptions): string {
  const iso = localIsoOrDate.length === 10 ? `${localIsoOrDate}T00:00` : localIsoOrDate;
  return new Date(`${iso}:00Z`).toLocaleDateString(SITE.locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
    ...opts,
  });
}

/** Whole days between two local dates, e.g. for "+1" next-day arrival badges. */
export function dayOffset(departLocal: string, arriveLocal: string): number {
  const a = Date.parse(`${departLocal.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${arriveLocal.slice(0, 10)}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/** "Prices last checked on December 1, 2026" style dates from a real timestamp. */
export function formatCheckedDate(iso: string): string {
  return new Date(iso).toLocaleDateString(SITE.locale, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/New_York',
  });
}

/** US phone display: +18005551234 -> (800) 555-1234 */
export function formatUsPhone(e164: string): string {
  const d = e164.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : e164;
}
