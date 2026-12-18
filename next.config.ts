import type { NextConfig } from 'next';
import imageSizes from './src/lib/image-sizes.json';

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
  // Freeze ALLOW_INDEXING at build time. Pages that revalidate on the running server would
  // otherwise re-read it from the runtime environment and turn "noindex" whenever the host
  // does not pass the variable (or passes a different value) to the container.
  env: { ALLOW_INDEXING: process.env.ALLOW_INDEXING === 'true' ? 'true' : 'false' },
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
    // Reads of the fare snapshot store (deal grids, "from" prices): re-read every 15 minutes.
    liveFares: { stale: 300, revalidate: 900, expire: 3600 },
    // Editorial content changes rarely.
    content: { stale: 3600, revalidate: 86_400, expire: 604_800 },
  },
  // Images are resized at build time (scripts/image-sizes.ts) and served as static files by a
  // custom loader, so the server never resizes or re-encodes an image at request time.
  images: {
    loader: 'custom',
    loaderFile: './src/lib/image-loader.ts',
    deviceSizes: imageSizes.deviceSizes,
    imageSizes: imageSizes.imageSizes,
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/img/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=604800' },
        ],
      },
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
