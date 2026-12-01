/**
 * The three departure dates sampled per tracked route (owner decision: max 3 per route, daily).
 * Round trips with a 7-night stay, 1 adult, economy.
 */
export const SAMPLE_KEYS = ['soon', 'mid', 'advance'] as const;
export type SampleKey = (typeof SAMPLE_KEYS)[number];

const OFFSET_DAYS: Record<SampleKey, number> = { soon: 14, mid: 45, advance: 90 };
export const STAY_NIGHTS = 7;

export const SAMPLE_LABELS: Record<SampleKey, string> = {
  soon: 'In about 2 weeks',
  mid: 'In about 6 weeks',
  advance: 'In about 3 months',
};

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Dates are computed from the UTC day, so every server instance samples the same dates. */
export function sampleDates(key: SampleKey, now = new Date()): { depart: string; return: string } {
  const base = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const depart = new Date(base + OFFSET_DAYS[key] * 86_400_000);
  const ret = new Date(depart.getTime() + STAY_NIGHTS * 86_400_000);
  return { depart: iso(depart), return: iso(ret) };
}
