import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { OG_SIZE } from '@/lib/seo/og';
import { ogDataFor, type OgData } from '@/lib/seo/og-data.server';

/**
 * GET /og/<page path>.jpg -> 1200x630 JPEG share image (Open Graph / Twitter).
 * Rendered with next/og, converted to JPEG with sharp, memoised per path.
 */
const cache = new Map<string, Buffer>();

// Brand font (Plus Jakarta Sans, SIL OFL), read once. WOFF because next/og cannot read WOFF2.
const font = (weight: 500 | 700 | 800) =>
  readFileSync(
    join(process.cwd(), 'assets', 'fonts', `plus-jakarta-sans-latin-${weight}-normal.woff`),
  );
const FONTS = [
  { name: 'Jakarta', data: font(500), weight: 500 as const, style: 'normal' as const },
  { name: 'Jakarta', data: font(700), weight: 700 as const, style: 'normal' as const },
  { name: 'Jakarta', data: font(800), weight: 800 as const, style: 'normal' as const },
];

function Card({ data }: { data: OgData }) {
  const titleSize = data.title.length > 48 ? 62 : data.title.length > 32 ? 72 : 84;
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
        background: 'linear-gradient(135deg, #0b1b33 0%, #122745 55%, #1a345c 100%)',
        color: '#ffffff',
        position: 'relative',
        fontFamily: 'Jakarta',
        fontWeight: 500,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: -220,
          right: -160,
          width: 640,
          height: 640,
          borderRadius: 640,
          background: 'radial-gradient(circle, rgba(30,107,255,0.55), rgba(30,107,255,0) 70%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: -260,
          left: -200,
          width: 560,
          height: 560,
          borderRadius: 560,
          background: 'radial-gradient(circle, rgba(255,91,58,0.35), rgba(255,91,58,0) 70%)',
        }}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <svg width="64" height="64" viewBox="0 0 40 40">
          <rect width="40" height="40" rx="11" fill="#1e6bff" />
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
        <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: -0.5 }}>
          Reservation of Flights
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 1000 }}>
        <div style={{ fontSize: 30, color: '#85b3ff', fontWeight: 600 }}>{data.eyebrow}</div>
        <div style={{ fontSize: titleSize, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>
          {data.title}
        </div>
        <div style={{ fontSize: 32, color: '#d9e3f2' }}>{data.subtitle}</div>
      </div>
      <div
        style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 26, color: '#b3c5e2' }}
      >
        <div style={{ width: 12, height: 12, borderRadius: 12, background: '#ff5b3a' }} />
        Real travel agents · No card details online
      </div>
    </div>
  );
}

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const last = path[path.length - 1] ?? '';
  if (!last.endsWith('.jpg')) return new Response('Not found', { status: 404 });
  const segments = [...path.slice(0, -1), last.slice(0, -4)];
  const key = segments.join('/');

  let jpg = cache.get(key);
  if (!jpg) {
    const data = ogDataFor(segments);
    if (!data) return new Response('Not found', { status: 404 });
    const png = Buffer.from(
      await new ImageResponse(<Card data={data} />, { ...OG_SIZE, fonts: FONTS }).arrayBuffer(),
    );
    jpg = await sharp(png).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
    if (cache.size > 500) cache.clear();
    cache.set(key, jpg);
  }

  return new Response(new Uint8Array(jpg), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
    },
  });
}
