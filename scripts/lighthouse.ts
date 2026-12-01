/**
 * Lighthouse (mobile + desktop) on key templates, median of N runs per page.
 *   node scripts/lighthouse.ts [base=http://localhost:3210] [--runs=3] [--mobile] [--pages=/,/deals/]
 *
 * For meaningful numbers: run against a production build made with ALLOW_INDEXING=true
 * (otherwise SEO is capped by the staging noindex) and start the server with FARE_SAMPLING=off
 * so background fare searches don't compete for CPU. Local results vary with machine load; the
 * definitive check is PageSpeed Insights after deployment.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith('--')) ?? 'http://localhost:3210').replace(/\/$/, '');
const runs = Number(args.find((a) => a.startsWith('--runs='))?.slice(7) ?? 3);
const onlyPages = args
  .find((a) => a.startsWith('--pages='))
  ?.slice(8)
  .split(',');
const presets = args.includes('--mobile')
  ? (['mobile'] as const)
  : (['mobile', 'desktop'] as const);
const chrome = [
  process.env.CHROME_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find((p) => p && existsSync(p));

const PAGES = [
  '/',
  '/flights/new-york-to-london/',
  '/destinations/europe/united-kingdom/london/',
  '/airports/john-f-kennedy-international-airport-jfk/',
  '/deals/',
  '/travel-guides/how-to-find-cheap-flights/',
];
const CATS = ['performance', 'accessibility', 'best-practices', 'seo'] as const;
const out = join(tmpdir(), 'rof-lighthouse');
mkdirSync(out, { recursive: true });

interface Result {
  scores: Record<(typeof CATS)[number], number>;
  lcp: number;
  tbt: number;
  cls: number;
}

function run(url: string, preset: 'mobile' | 'desktop', i: number): Result {
  const file = join(out, `${preset}-${i}-${url.replace(/\W+/g, '_')}.json`);
  const flags = [
    '-y',
    'lighthouse@12',
    url,
    '--quiet',
    '--chrome-flags=--headless=new',
    `--only-categories=${CATS.join(',')}`,
    '--output=json',
    `--output-path=${file}`,
    ...(preset === 'desktop' ? ['--preset=desktop'] : []),
  ];
  if (existsSync(file)) rmSync(file);
  try {
    execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', flags, {
      stdio: 'ignore',
      env: { ...process.env, CHROME_PATH: chrome },
      shell: process.platform === 'win32',
    });
  } catch (err) {
    // On Windows chrome-launcher often fails to delete its temp profile (EPERM) after the report
    // has been written; only treat it as a failure if there is no report.
    if (!existsSync(file)) throw err;
  }
  const r = JSON.parse(readFileSync(file, 'utf8'));
  return {
    scores: Object.fromEntries(
      CATS.map((c) => [c, Math.round(r.categories[c].score * 100)]),
    ) as Result['scores'],
    lcp: r.audits['largest-contentful-paint'].numericValue,
    tbt: r.audits['total-blocking-time'].numericValue,
    cls: r.audits['cumulative-layout-shift'].numericValue,
  };
}

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

for (const preset of presets) {
  console.log(`\n${preset.toUpperCase()} (median of ${runs})`);
  console.log('page'.padEnd(50), 'perf a11y best seo   LCP     TBT    CLS');
  for (const page of onlyPages ?? PAGES) {
    const results = Array.from({ length: runs }, (_, i) => run(base + page, preset, i));
    const m = (f: (r: Result) => number) => median(results.map(f));
    console.log(
      page.padEnd(50),
      CATS.map((c) => String(m((r) => r.scores[c])).padStart(4)).join(' '),
      `${(m((r) => r.lcp) / 1000).toFixed(1)}s`.padStart(6),
      `${Math.round(m((r) => r.tbt))}ms`.padStart(7),
      m((r) => r.cls)
        .toFixed(3)
        .padStart(6),
    );
  }
}
