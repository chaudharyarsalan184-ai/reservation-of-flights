/**
 * Crawls the running site from "/" and checks every internal link.
 *   node scripts/check-links.ts [base=http://localhost:3210]
 * Reports non-200 responses (redirects included: internal links should point at canonical URLs)
 * and pages whose HTML lacks an <h1>. Exits 1 on any problem.
 */
const base = (process.argv[2] ?? 'http://localhost:3210').replace(/\/$/, '');
const SKIP = /^\/(_next|api|search|booking)\b/;

const seen = new Set<string>(['/']);
const queue = ['/'];
const problems: string[] = [];
const linkedFrom = new Map<string, string>();
let pages = 0;

async function visit(path: string) {
  const res = await fetch(base + path, { redirect: 'manual' });
  if (res.status !== 200) {
    problems.push(
      `${res.status} ${path}${res.headers.get('location') ? ` -> ${res.headers.get('location')}` : ''} (linked from ${linkedFrom.get(path) ?? 'start'})`,
    );
    return;
  }
  const type = res.headers.get('content-type') ?? '';
  if (!type.includes('text/html')) return;
  const html = await res.text();
  pages++;
  if (!/<h1[\s>]/.test(html)) problems.push(`no <h1> on ${path}`);
  for (const m of html.matchAll(/href="(\/[^"#?]*)(?:[?#][^"]*)?"/g)) {
    const href = m[1]!;
    if (SKIP.test(href) || /\.[a-z0-9]{2,5}$/i.test(href)) continue;
    if (!seen.has(href)) {
      seen.add(href);
      linkedFrom.set(href, path);
      queue.push(href);
    }
  }
}

while (queue.length) {
  const batch = queue.splice(0, 8);
  await Promise.all(batch.map(visit));
}

// Unknown URLs must answer a real 404 (not a streamed 200 "soft 404").
for (const path of [
  '/this-page-does-not-exist/',
  '/flights/no-such-route/',
  '/destinations/europe/no-such-country/',
  '/deals/no-such-category/',
]) {
  const res = await fetch(base + path, { redirect: 'manual' });
  if (res.status !== 404) problems.push(`${res.status} for unknown URL ${path} (expected 404)`);
}

for (const p of problems) console.log(`PROBLEM ${p}`);
console.log(
  `\nCrawled ${pages} HTML pages, ${seen.size} internal URLs, ${problems.length} problems`,
);
process.exit(problems.length ? 1 : 0);

export {};
