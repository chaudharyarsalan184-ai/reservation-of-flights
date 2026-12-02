/**
 * Writes a resized copy of every image in public/images/ for each width next/image can request
 * (src/lib/image-sizes.json) to public/img/<width>/<same path>. Used by src/lib/image-loader.ts.
 * Runs before dev and build; files that are already newer than their source are skipped.
 *
 *   node scripts/image-sizes.ts          generate missing/outdated sizes
 *   node scripts/image-sizes.ts --clean  delete public/img first
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'public', 'images');
const OUT = join(root, 'public', 'img');
const QUALITY = 75;
const sizes = JSON.parse(readFileSync(join(root, 'src', 'lib', 'image-sizes.json'), 'utf8')) as {
  deviceSizes: number[];
  imageSizes: number[];
};
const WIDTHS = [...new Set([...sizes.imageSizes, ...sizes.deviceSizes])].sort((a, b) => a - b);

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.webp') ? [join(dir, e.name)] : [],
  );
}

if (process.argv.includes('--clean')) rmSync(OUT, { recursive: true, force: true });

const files = walk(SRC);
let written = 0;
const started = Date.now();
await Promise.all(
  files.map(async (file) => {
    const rel = relative(SRC, file);
    const srcTime = statSync(file).mtimeMs;
    for (const w of WIDTHS) {
      const out = join(OUT, String(w), rel);
      if (existsSync(out) && statSync(out).mtimeMs >= srcTime) continue;
      mkdirSync(dirname(out), { recursive: true });
      await sharp(file)
        .resize({ width: w, withoutEnlargement: true })
        .webp({ quality: QUALITY, effort: 4 })
        .toFile(out);
      written++;
    }
  }),
);
console.log(
  `[image-sizes] ${files.length} image(s) x ${WIDTHS.length} widths: ${written} written in ${((Date.now() - started) / 1000).toFixed(1)} s`,
);
