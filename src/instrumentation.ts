/**
 * Start the daily fare sampler when the server boots. Pages now read fares from a cache, so the
 * sampler can no longer rely on the first page request to start it.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { startFareSampler } = await import('@/lib/fares/store.server');
  startFareSampler();
}
