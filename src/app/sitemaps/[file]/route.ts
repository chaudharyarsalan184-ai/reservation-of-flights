import { SITEMAP_TYPES, siteUrls, type SitemapType } from '@/lib/seo/site-urls.server';
import { absoluteUrl } from '@/lib/site';

const escapeXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function generateStaticParams() {
  return SITEMAP_TYPES.map((t) => ({ file: `${t}.xml` }));
}

/** /sitemaps/<type>.xml */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const type = file.replace(/\.xml$/, '') as SitemapType;
  if (!file.endsWith('.xml') || !SITEMAP_TYPES.includes(type))
    return new Response('Not found', { status: 404 });
  const rows = siteUrls(type).map(
    (u) =>
      `  <url>\n    <loc>${escapeXml(absoluteUrl(u.path))}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}\n  </url>`,
  );
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`;
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
