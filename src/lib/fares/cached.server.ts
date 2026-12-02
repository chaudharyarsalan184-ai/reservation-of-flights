import 'server-only';
import { cacheLife } from 'next/cache';
import { liveDeals, type LiveDeal } from './deals.server';
import { getCheapestSample } from './store.server';

/*
 * Cached reads of the fare snapshot store. The store only changes when the sampler finishes a
 * route, so pages read it through these instead of at request time (connection()). That keeps
 * the home page, route and deal listings fully pre-rendered: the deal grid and "from" prices are
 * part of the first HTML bytes instead of a streamed hole at the end of the document.
 * Freshness rules are unchanged: anything older than 36 h is dropped inside liveDeals/getCheapestSample,
 * and the 'liveFares' profile re-reads the store every 15 minutes.
 */

export async function cachedLiveDeals(category?: string): Promise<LiveDeal[]> {
  'use cache';
  cacheLife('liveFares');
  return liveDeals(category);
}

export async function cachedCheapestSample(route: string) {
  'use cache';
  cacheLife('liveFares');
  return getCheapestSample(route);
}
