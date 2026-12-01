import type { NextConfig } from 'next';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

const nextConfig: NextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
  // Every indexable URL ends in "/". The proxy performs the redirect itself
  // (together with host, https, lowercase and legacy-URL fixes) so that every
  // wrong URL reaches its canonical form in a single 301 hop.
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  // Content JSON is read at request time too (live deal lists), so ship it with the server.
  outputFileTracingIncludes: { '/**': ['./content/**/*.json', './assets/fonts/*.woff'] },
  cacheComponents: true,
  partialPrefetching: true,
  // The home folder above this repo has its own lockfile; pin the workspace root here.
  turbopack: { root: process.cwd() },
  cacheLife: {
    // Sampled route prices: refreshed once a day (owner decision, Phase 1).
    fares: { stale: 3600, revalidate: 86_400, expire: 172_800 },
    // Editorial content changes rarely.
    content: { stale: 3600, revalidate: 86_400, expire: 604_800 },
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [360, 414, 640, 768, 1024, 1280, 1440, 1920, 2560],
    imageSizes: [32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 2_678_400,
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/search/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }] },
      {
        source: '/booking/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      { source: '/api/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
    ];
  },
};

export default nextConfig;
