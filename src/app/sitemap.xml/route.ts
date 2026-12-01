import { SITEMAP_TYPES, siteUrls } from '@/lib/seo/site-urls.server';
import { SITE } from '@/lib/site';

/** Sitemap index: one child sitemap per content type. */
export function GET() {
  const items = SITEMAP_TYPES.map((type) => {
    const lastmod = siteUrls(type)
      .map((u) => u.lastmod)
      .filter(Boolean)
      .sort()
      .at(-1);
    return `  <sitemap>\n    <loc>${SITE.url}/sitemaps/${type}.xml</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}\n  </sitemap>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join('\n')}\n</sitemapindex>\n`;
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
