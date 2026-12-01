import 'server-only';

/** Small fixed-window limiter per client IP, to protect the upstream API quota. */
const windows = new Map<string, { start: number; count: number }>();

export function rateLimit(ip: string, limit: number, windowMs = 60_000): boolean {
  const now = Date.now();
  const w = windows.get(ip);
  if (!w || now - w.start > windowMs) {
    windows.set(ip, { start: now, count: 1 });
    if (windows.size > 5000) windows.clear();
    return true;
  }
  w.count++;
  return w.count <= limit;
}

export function clientIp(headers: Headers): string {
  return (
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'unknown'
  );
}
