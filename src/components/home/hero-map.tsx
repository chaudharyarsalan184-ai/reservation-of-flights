import type { CSSProperties } from 'react';
import BOX from '@/lib/hero-map-box.json';

/**
 * Decorative background of the home hero: a dotted world map laid back in 3D perspective, with
 * glowing flight routes from our US hubs and pulsing city pins. Pure server-rendered SVG + CSS
 * (see "Home hero map" in globals.css), no JavaScript. The land dots are a cached static file
 * (public/hero/world-dots.svg, built by scripts/world-dots.ts); only the routes are inline.
 */

const W = BOX.lonMax - BOX.lonMin;
const H = BOX.latMax - BOX.latMin;

// [lat, lon] of the airports drawn on the map.
const HUBS = {
  JFK: [40.64, -73.78],
  LAX: [33.94, -118.41],
  ORD: [41.98, -87.9],
  MIA: [25.79, -80.29],
  CUN: [21.04, -86.87],
  GIG: [-22.81, -43.25],
  LHR: [51.47, -0.45],
  MAD: [40.47, -3.56],
  FCO: [41.8, 12.25],
  DXB: [25.25, 55.36],
  DEL: [28.56, 77.1],
} as const;
type Hub = keyof typeof HUBS;

// Routes we sell (content/catalog.ts ROUTES). `dur` and `delay` stagger the moving lights.
const ROUTES: { from: Hub; to: Hub; dur: number; delay: number }[] = [
  { from: 'JFK', to: 'LHR', dur: 7, delay: 0 },
  { from: 'JFK', to: 'DXB', dur: 10, delay: -3 },
  { from: 'JFK', to: 'DEL', dur: 11, delay: -7.5 },
  { from: 'JFK', to: 'FCO', dur: 8, delay: -5 },
  { from: 'LAX', to: 'LHR', dur: 10, delay: -1.5 },
  { from: 'LAX', to: 'JFK', dur: 6, delay: -2.5 },
  { from: 'ORD', to: 'LHR', dur: 8, delay: -6 },
  { from: 'ORD', to: 'CUN', dur: 5, delay: -1 },
  { from: 'MIA', to: 'MAD', dur: 8, delay: -4 },
  { from: 'MIA', to: 'GIG', dur: 7, delay: -2 },
];

const r1 = (n: number) => Math.round(n * 10) / 10;
const project = (hub: Hub) => {
  const [lat, lon] = HUBS[hub];
  return [r1(lon - BOX.lonMin), r1(BOX.latMax - lat)] as const;
};

/** Curved route: a quadratic Bézier bowed towards the pole, more for longer flights. */
function arc(from: Hub, to: Hub): string {
  const [x1, y1] = project(from);
  const [x2, y2] = project(to);
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const cx = r1((x1 + x2) / 2);
  const cy = r1((y1 + y2) / 2 - dist * 0.28);
  return `M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`;
}

const ARCS = ROUTES.map((r) => ({ ...r, d: arc(r.from, r.to) }));
const PINS = [...new Set(ROUTES.flatMap((r) => [r.from, r.to]))].map((hub, i) => ({
  hub,
  xy: project(hub),
  delay: `-${((i * 0.7) % 2.6).toFixed(1)}s`,
}));

// Deterministic pseudo-random stars (same markup on every render).
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}
const STARS = Array.from({ length: 14 }, (_, i) => ({
  left: `${(rand(i + 1) * 100).toFixed(1)}%`,
  top: `${(rand(i + 101) * 30).toFixed(1)}%`,
  '--s': `${(1 + rand(i + 201) * 1.5).toFixed(1)}px`,
  '--d': `${(3 + rand(i + 301) * 4).toFixed(1)}s`,
  '--delay': `-${(rand(i + 401) * 6).toFixed(1)}s`,
}));

export function HeroMap() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {STARS.map((s, i) => (
        <span key={i} className="hero-star" style={s as CSSProperties} />
      ))}

      <div className="hero-map-stage">
        <div className="hero-map">
          <div className="hero-map-drift">
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG, no optimisation needed */}
            <img
              src="/hero/world-dots.svg"
              alt=""
              width={W}
              height={H}
              decoding="async"
              className="absolute inset-0 size-full"
            />
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full overflow-visible">
              <defs>
                <linearGradient id="hero-arc-line" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0" stopColor="#85b3ff" stopOpacity="0.15" />
                  <stop offset="0.5" stopColor="#85b3ff" stopOpacity="0.6" />
                  <stop offset="1" stopColor="#ff9f85" stopOpacity="0.5" />
                </linearGradient>
              </defs>
              {ARCS.map((a) => (
                <g key={`${a.from}-${a.to}`}>
                  <path d={a.d} className="hero-arc" />
                  <path
                    d={a.d}
                    pathLength={100}
                    className="hero-arc-light"
                    style={{ '--d': `${a.dur}s`, '--delay': `${a.delay}s` } as CSSProperties}
                  />
                </g>
              ))}
              {PINS.map((p) => (
                <g key={p.hub} transform={`translate(${p.xy[0]} ${p.xy[1]})`}>
                  <circle r="2.6" className="hero-pin-ring" style={{ animationDelay: p.delay }} />
                  <circle r="1.05" className="hero-pin-dot" />
                </g>
              ))}
            </svg>
          </div>
        </div>
      </div>

      <span className="hero-scrim" />
      <span className="hero-fade" />
    </div>
  );
}
