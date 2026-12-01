/**
 * SEO audit of every URL in the sitemaps (run against a production build):
 *   node scripts/check-seo.ts [base=http://localhost:3210]
 *
 * Per page: HTTP 200, one <h1>, title ≤60 chars, description ≤155 chars, canonical = self,
 * Open Graph + Twitter tags, share image reachable, JSON-LD parses, sitewide Organization +
 * WebSite, BreadcrumbList on non-home pages, and type-specific required fields.
 * Also flags duplicate titles and descriptions. Exits 1 on any error.
 */
const base = (process.argv[2] ?? 'http://localhost:3210').replace(/\/$/, '');
const SITE = 'https://www.reservationofflights.com';

const errors: string[] = [];
const warnings: string[] = [];
const titles = new Map<string, string>();
const descriptions = new Map<string, string>();
const typeCounts = new Map<string, number>();

const decode = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
const meta = (html: string, attr: 'name' | 'property', key: string) =>
  html.match(new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`))?.[1];

async function sitemapUrls(): Promise<string[]> {
  const index = await (await fetch(`${base}/sitemap.xml`)).text();
  const maps = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!.replace(SITE, base));
  const urls: string[] = [];
  for (const m of maps) {
    const xml = await (await fetch(m)).text();
    urls.push(...[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1]!.replace(SITE, '')));
  }
  return urls;
}

type Node = Record<string, unknown> & { '@type'?: string | string[] };

function collect(node: unknown, out: Node[]) {
  if (Array.isArray(node)) node.forEach((n) => collect(n, out));
  else if (node && typeof node === 'object') {
    const n = node as Node;
    if (n['@type']) out.push(n);
    if (Array.isArray(n['@graph'])) collect(n['@graph'], out);
  }
}
const types = (n: Node) => (Array.isArray(n['@type']) ? n['@type'] : [n['@type'] ?? '']);

const REQUIRED: Record<string, string[]> = {
  Organization: ['name', 'url', 'logo'],
  WebSite: ['name', 'url'],
  BreadcrumbList: ['itemListElement'],
  FAQPage: ['mainEntity'],
  Airport: ['name', 'iataCode'],
  Airline: ['name', 'iataCode'],
  BlogPosting: ['headline', 'datePublished', 'dateModified', 'author', 'publisher'],
  Offer: ['price', 'priceCurrency', 'validThrough'],
  TouristDestination: ['name', 'url'],
  Trip: ['name', 'itinerary'],
  HowTo: ['name', 'step'],
};

async function audit(path: string) {
  const res = await fetch(base + path, { redirect: 'manual' });
  if (res.status !== 200) return errors.push(`${path}: HTTP ${res.status}`);
  const html = await res.text();
  const head = html.slice(0, html.indexOf('</head>'));

  const h1s = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1s !== 1) errors.push(`${path}: ${h1s} <h1> elements`);

  const title = decode(head.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  if (!title) errors.push(`${path}: missing <title>`);
  else if (title.length > 60) errors.push(`${path}: title ${title.length} chars: "${title}"`);
  if (titles.has(title)) errors.push(`${path}: duplicate title with ${titles.get(title)}`);
  titles.set(title, path);

  const desc = decode(meta(head, 'name', 'description') ?? '');
  if (!desc) errors.push(`${path}: missing meta description`);
  else if (desc.length > 155) errors.push(`${path}: description ${desc.length} chars`);
  if (desc && descriptions.has(desc))
    warnings.push(`${path}: same description as ${descriptions.get(desc)}`);
  descriptions.set(desc, path);

  const canonical = head.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (canonical !== SITE + path) errors.push(`${path}: canonical ${canonical ?? 'missing'}`);

  for (const p of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type']) {
    if (!meta(head, 'property', p)) errors.push(`${path}: missing ${p}`);
  }
  if (meta(head, 'name', 'twitter:card') !== 'summary_large_image')
    errors.push(`${path}: twitter:card`);
  const ogImage = meta(head, 'property', 'og:image');
  if (ogImage) {
    const img = await fetch(ogImage.replace(SITE, base));
    if (img.status !== 200 || !(img.headers.get('content-type') ?? '').includes('image/jpeg')) {
      errors.push(`${path}: og:image ${img.status} ${img.headers.get('content-type')}`);
    }
  }

  const nodes: Node[] = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      collect(JSON.parse(m[1]!), nodes);
    } catch {
      errors.push(`${path}: JSON-LD does not parse`);
    }
  }
  const all = nodes.flatMap(types);
  for (const t of new Set(all)) typeCounts.set(t, (typeCounts.get(t) ?? 0) + 1);
  if (!all.includes('Organization') || !all.includes('WebSite'))
    errors.push(`${path}: missing sitewide Organization/WebSite`);
  if (path !== '/' && !all.includes('BreadcrumbList'))
    errors.push(`${path}: missing BreadcrumbList`);
  if (all.filter((t) => t === 'FAQPage').length > 1) errors.push(`${path}: more than one FAQPage`);
  if (all.includes('AggregateRating') || all.includes('Review'))
    errors.push(`${path}: rating/review markup is not allowed`);
  for (const n of nodes) {
    for (const t of types(n)) {
      for (const field of REQUIRED[t] ?? []) {
        const v = n[field];
        if (v === undefined || v === '' || (Array.isArray(v) && !v.length))
          errors.push(`${path}: ${t} missing ${field}`);
      }
    }
  }
}

const urls = await sitemapUrls();
for (let i = 0; i < urls.length; i += 6) await Promise.all(urls.slice(i, i + 6).map(audit));

for (const w of warnings) console.log(`warn  ${w}`);
for (const e of errors) console.log(`ERROR ${e}`);
console.log('\nStructured data types found (pages):');
console.log(
  [...typeCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([t, n]) => `  ${t}: ${n}`)
    .join('\n'),
);
console.log(
  `\n${urls.length} sitemap URLs audited, ${errors.length} errors, ${warnings.length} warnings`,
);
process.exit(errors.length ? 1 : 0);

export {};
