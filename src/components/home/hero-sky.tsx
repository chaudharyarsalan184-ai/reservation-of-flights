import type { CSSProperties } from 'react';

/**
 * Decorative animated sky behind the home hero: twinkling stars, drifting clouds, a plane flying
 * a curved route between two airport pins, a distant plane and a cloud bank that blends into the
 * page. Pure server-rendered HTML + CSS (see "Home hero sky" in globals.css), no JavaScript.
 */

/** Top-view airliner pointing right (0deg = flying to the right). */
export function PlaneGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="currentColor" aria-hidden className={className}>
      <path d="M62 32c0-2-2.2-3.4-5-3.4H40.5L24.5 6h-6.2l8 22.6H13L7.4 20.5H2.6L5.4 32l-2.8 11.5h4.8L13 35.4h13.3L18.3 58h6.2l16-22.6H57c2.8 0 5-1.4 5-3.4Z" />
    </svg>
  );
}

// Plane path inside the 16:9 flight zone, in % of its width/height (quadratic Bézier).
const P0 = [4, 90] as const;
const P1 = [50, 86] as const;
const P2 = [95, 10] as const;
const ASPECT = 9 / 16;

function planeKeyframes(): string {
  const at = (t: number, i: 0 | 1) =>
    (1 - t) ** 2 * P0[i] + 2 * (1 - t) * t * P1[i] + t ** 2 * P2[i];
  const angle = (t: number) => {
    const dx = 2 * (1 - t) * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0]);
    const dy = 2 * (1 - t) * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1]);
    return (Math.atan2(dy * ASPECT, dx) * 180) / Math.PI;
  };
  const frame = (t: number) =>
    `translate(${at(t, 0).toFixed(2)}cqw, ${at(t, 1).toFixed(2)}cqh) rotate(${angle(t).toFixed(1)}deg) scale(${(0.72 + 0.4 * t).toFixed(2)})`;
  const steps = Array.from({ length: 11 }, (_, i) => i / 10);
  const flight = steps
    .map((t) => {
      const pct = +(t * 82).toFixed(1);
      const opacity = t === 0 || t === 1 ? 0 : 1;
      return `${pct}%{transform:${frame(t)};opacity:${opacity}}`;
    })
    .join('');
  // Resting position (reduced motion) is part-way along the route.
  return `@keyframes hero-plane-fly{${flight}100%{transform:${frame(1)};opacity:0}}.hero-plane{transform:${frame(0.62)}}`;
}
const PLANE_CSS = planeKeyframes();

// Deterministic pseudo-random stars (same markup on every render, no hydration involved).
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}
const STARS = Array.from({ length: 34 }, (_, i) => ({
  left: `${(rand(i + 1) * 100).toFixed(1)}%`,
  top: `${(rand(i + 101) * 48).toFixed(1)}%`,
  '--s': `${(1 + rand(i + 201) * 2).toFixed(1)}px`,
  '--d': `${(3 + rand(i + 301) * 4).toFixed(1)}s`,
  '--delay': `-${(rand(i + 401) * 6).toFixed(1)}s`,
}));

const CLOUDS = [
  { x: '6vw', y: '10%', w: 'clamp(9rem,22vw,22rem)', o: 0.22, d: '110s', delay: '-20s' },
  { x: '48vw', y: '4%', w: 'clamp(7rem,14vw,15rem)', o: 0.16, d: '140s', delay: '-70s' },
  { x: '70vw', y: '30%', w: 'clamp(10rem,26vw,26rem)', o: 0.2, d: '95s', delay: '-40s' },
  { x: '20vw', y: '46%', w: 'clamp(12rem,30vw,30rem)', o: 0.14, d: '120s', delay: '-85s' },
  { x: '60vw', y: '62%', w: 'clamp(14rem,34vw,34rem)', o: 0.18, d: '80s', delay: '-10s' },
  { x: '0vw', y: '72%', w: 'clamp(12rem,28vw,28rem)', o: 0.24, d: '70s', delay: '-50s' },
];

export function HeroSky() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <style>{PLANE_CSS}</style>
      {STARS.map((s, i) => (
        <span key={i} className="hero-star" style={s as CSSProperties} />
      ))}
      {CLOUDS.map((c, i) => (
        <span
          key={i}
          className="hero-cloud"
          style={
            {
              '--x': c.x,
              '--y': c.y,
              '--w': c.w,
              '--o': c.o,
              '--d': c.d,
              '--delay': c.delay,
            } as CSSProperties
          }
        />
      ))}
      <span className="hero-plane-far" style={{ '--y': '9%' } as CSSProperties}>
        <PlaneGlyph />
      </span>

      {/* Main flight: from the left of the zone up to its top-right corner. */}
      <div className="hero-flight top-[3%] right-[-6%] w-[86%] opacity-80 sm:w-[64%] lg:top-[6%] lg:right-[1%] lg:w-[46%] lg:opacity-100">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
        >
          <path
            d={`M${P0.join(' ')}Q${P1.join(' ')} ${P2.join(' ')}`}
            fill="none"
            stroke="white"
            strokeOpacity="0.45"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="1 9"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span className="hero-pin" style={{ left: `${P0[0]}%`, top: `${P0[1]}%` }} />
        <span className="hero-pin" style={{ left: `${P2[0]}%`, top: `${P2[1]}%` }} />
        <span
          className="absolute hidden -translate-x-1/2 rounded-full bg-white/10 px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-white ring-1 ring-white/20 backdrop-blur-sm lg:block"
          style={{ left: `${P2[0]}%`, top: `calc(${P2[1]}% + 0.9rem)` }}
        >
          LHR
        </span>
        <span className="hero-plane">
          <PlaneGlyph />
        </span>
      </div>

      <span className="hero-bank" />
    </div>
  );
}
