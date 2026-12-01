/**
 * Calendar-date helpers on ISO "YYYY-MM-DD" strings, computed in UTC so a date never shifts
 * with the viewer's timezone. Client-safe.
 */

const DAY = 86_400_000;

export const toIso = (d: Date) => d.toISOString().slice(0, 10);
export const fromIso = (iso: string) => new Date(`${iso}T00:00:00Z`);
export const addDays = (iso: string, n: number) =>
  toIso(new Date(fromIso(iso).getTime() + n * DAY));
export const diffDays = (a: string, b: string) =>
  Math.round((fromIso(b).getTime() - fromIso(a).getTime()) / DAY);

/** Today in the viewer's own calendar (not UTC), as ISO. */
export function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addMonths(year: number, month: number, n: number): { year: number; month: number } {
  const m = month + n;
  return { year: year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 };
}

/** Weeks (Sunday first, US convention) for a month; null for leading/trailing blanks. */
export function monthWeeks(year: number, month: number): (string | null)[][] {
  const first = new Date(Date.UTC(year, month, 1));
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array(first.getUTCDay()).fill(null);
  for (let d = 1; d <= days; d++) cells.push(toIso(new Date(Date.UTC(year, month, d))));
  while (cells.length % 7) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export const monthLabel = (year: number, month: number) =>
  new Date(Date.UTC(year, month, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

export const shortDate = (iso: string) =>
  fromIso(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

export const longDate = (iso: string) =>
  fromIso(iso).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
