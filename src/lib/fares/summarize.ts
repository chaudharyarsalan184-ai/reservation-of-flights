import type { FlightOffer } from '@/lib/api/types';

/** What we keep from one sampled search: real numbers only, no raw offers. */
export interface SampleSummary {
  depart: string;
  return: string;
  currency: string;
  /** Cheapest round-trip total for 1 adult, economy. */
  cheapest: { price: number; carrier: string; stops: number; outboundMinutes: number } | null;
  cheapestNonstop: { price: number; carrier: string; outboundMinutes: number } | null;
  /** Validating carriers seen in results, most frequent first. */
  carriers: string[];
  /** Carriers offering a nonstop outbound itinerary. */
  nonstopCarriers: string[];
  /** Fastest nonstop outbound duration seen (minutes). */
  fastestNonstopMinutes: number | null;
  offerCount: number;
}

export function summarizeOffers(
  offers: FlightOffer[],
  dates: { depart: string; return: string },
): SampleSummary {
  const counts = new Map<string, number>();
  const nonstopCarriers = new Set<string>();
  let cheapest: SampleSummary['cheapest'] = null;
  let cheapestNonstop: SampleSummary['cheapestNonstop'] = null;
  let fastest: number | null = null;
  let currency = 'USD';

  for (const o of offers) {
    const out = o.itineraries[0];
    if (!out) continue;
    currency = o.price.currency;
    counts.set(o.validatingCarrier, (counts.get(o.validatingCarrier) ?? 0) + 1);
    if (!cheapest || o.price.total < cheapest.price) {
      cheapest = {
        price: o.price.total,
        carrier: o.validatingCarrier,
        stops: out.stops,
        outboundMinutes: out.durationMinutes,
      };
    }
    if (out.stops === 0) {
      nonstopCarriers.add(o.validatingCarrier);
      fastest = fastest === null ? out.durationMinutes : Math.min(fastest, out.durationMinutes);
      if (!cheapestNonstop || o.price.total < cheapestNonstop.price) {
        cheapestNonstop = {
          price: o.price.total,
          carrier: o.validatingCarrier,
          outboundMinutes: out.durationMinutes,
        };
      }
    }
  }

  return {
    ...dates,
    currency,
    cheapest,
    cheapestNonstop,
    carriers: [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c),
    nonstopCarriers: [...nonstopCarriers],
    fastestNonstopMinutes: fastest,
    offerCount: offers.length,
  };
}
