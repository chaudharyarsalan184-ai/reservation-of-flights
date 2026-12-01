/**
 * Image pipeline: converts source photos to optimised WebP with clean, descriptive URLs.
 *
 *   npm run images            convert new/changed files in images-src/ -> public/images/
 *   npm run images -- --check validate file names only (CI)
 *   npm run images -- --variants  also write fixed-width copies (-480w/-960w/-1600w) for use
 *                                 outside next/image (emails, CSS backgrounds)
 *
 * Rules (enforced):
 *   - images-src/ mirrors the site: destinations/<city>/, airports/<iata>/, airlines/<slug>/,
 *     deals/, guides/<slug>/, home/, brand/
 *   - file names are lowercase, hyphenated and descriptive: "eiffel-tower-paris-at-sunset.jpg"
 *     (no IMG_1234, DSC_, camera numbers or hashes)
 *   - output: WebP, longest side <= 2400 px, EXIF/GPS metadata stripped, orientation applied
 *   - src/generated/image-manifest.json records width, height, bytes and a tiny blur placeholder,
 *     so pages reserve the exact space (no layout shift) and can show a blurred preview
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// Overridable for tests.
const SRC = process.env.IMAGES_SRC ?? join(root, 'images-src');
const OUT = process.env.IMAGES_OUT ?? join(root, 'public', 'images');
const MANIFEST =
  process.env.IMAGES_MANIFEST ?? join(root, 'src', 'generated', 'image-manifest.json');

const INPUT_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tif', '.tiff']);
const SECTIONS = new Set([
  'destinations',
  'airports',
  'airlines',
  'deals',
  'guides',
  'home',
  'brand',
]);
const MAX_SIDE = 2400;
const QUALITY = 78;
const VARIANT_WIDTHS = [480, 960, 1600];

const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const withVariants = args.includes('--variants');

export interface ManifestEntry {
  width: number;
  height: number;
  bytes: number;
  blurDataURL: string;
  sourceHash: string;
}
type Manifest = Record<string, ManifestEntry>;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CAMERA_NAME = /^(img|dsc|dscn|dcim|pxl|photo|image|screenshot|whatsapp|mvimg|gopr)[-_]?\d/i;
const HASHY = /[a-f0-9]{12,}|\d{6,}/;

/** Returns a list of problems with a source path (relative to images-src). */
export function validateName(rel: string): string[] {
  const problems: string[] = [];
  const parts = rel.split(/[\\/]/);
  const file = parts.pop()!;
  const ext = extname(file).toLowerCase();
  const base = file.slice(0, -ext.length);
  if (!INPUT_EXT.has(ext)) problems.push(`unsupported file type "${ext}"`);
  if (!parts.length || !SECTIONS.has(parts[0]!)) {
    problems.push(`must be inside one of: ${[...SECTIONS].join(', ')}`);
  }
  for (const p of parts)
    if (!SLUG.test(p)) problems.push(`folder "${p}" must be lowercase-hyphenated`);
  if (!SLUG.test(base))
    problems.push(`name "${base}" must be lowercase words separated by hyphens`);
  if (CAMERA_NAME.test(base) || HASHY.test(base))
    problems.push(`name "${base}" looks like a camera/hash name; describe the photo`);
  if (SLUG.test(base) && base.split('-').length < 2)
    problems.push(`name "${base}" is too short; use 2+ descriptive words`);
  return problems;
}

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (name.startsWith('.') || /^readme(\.md)?$/i.test(name)) return [];
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

async function convert(file: string, manifest: Manifest) {
  const rel = relative(SRC, file).split(sep).join('/');
  const outRel = rel.replace(/\.[^.]+$/, '.webp');
  const publicPath = `/images/${outRel}`;
  const outFile = join(OUT, outRel);
  const input = readFileSync(file);
  const sourceHash = createHash('sha1').update(input).digest('hex').slice(0, 16);
  if (manifest[publicPath]?.sourceHash === sourceHash && existsSync(outFile))
    return {
      publicPath,
      skipped: true,
      inBytes: input.length,
      outBytes: manifest[publicPath]!.bytes,
    };

  mkdirSync(dirname(outFile), { recursive: true });
  // .rotate() applies EXIF orientation; sharp drops all metadata (EXIF, GPS, ICC) unless asked to keep it.
  const pipeline = sharp(input)
    .rotate()
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true });
  const { data, info } = await pipeline
    .clone()
    .webp({ quality: QUALITY, effort: 5, smartSubsample: true })
    .toBuffer({ resolveWithObject: true });
  writeFileSync(outFile, data);

  const blur = await pipeline
    .clone()
    .resize(16, 16, { fit: 'inside' })
    .webp({ quality: 40 })
    .toBuffer();
  manifest[publicPath] = {
    width: info.width,
    height: info.height,
    bytes: data.length,
    blurDataURL: `data:image/webp;base64,${blur.toString('base64')}`,
    sourceHash,
  };

  if (withVariants) {
    for (const w of VARIANT_WIDTHS.filter((x) => x < info.width)) {
      const v = await sharp(input)
        .rotate()
        .resize({ width: w })
        .webp({ quality: QUALITY, effort: 5 })
        .toBuffer();
      writeFileSync(outFile.replace(/\.webp$/, `-${w}w.webp`), v);
    }
  }
  return { publicPath, skipped: false, inBytes: input.length, outBytes: data.length };
}

async function main() {
  const files = walk(SRC);
  const problems = files.flatMap((f) =>
    validateName(relative(SRC, f)).map((p) => `${relative(SRC, f)}: ${p}`),
  );
  for (const p of problems) console.log(`NAME  ${p}`);
  if (problems.length) {
    console.log(
      `\n${problems.length} naming problem(s). Rename the files in images-src/ and run again.`,
    );
    process.exit(1);
  }
  if (checkOnly) {
    console.log(`${files.length} source image name(s) OK`);
    return;
  }

  const manifest: Manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};
  let saved = 0;
  for (const f of files) {
    const r = await convert(f, manifest);
    saved += r.inBytes - r.outBytes;
    console.log(
      `${r.skipped ? 'same ' : 'done '} ${r.publicPath}  ${(r.inBytes / 1024).toFixed(0)} KB -> ${(r.outBytes / 1024).toFixed(0)} KB`,
    );
  }
  // Forget images whose output no longer exists.
  for (const key of Object.keys(manifest)) {
    if (!existsSync(join(OUT, key.slice('/images/'.length)))) delete manifest[key];
  }
  mkdirSync(dirname(MANIFEST), { recursive: true });
  writeFileSync(
    MANIFEST,
    JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2) + '\n',
  );
  console.log(
    `\n${files.length} image(s), ${(saved / 1024 / 1024).toFixed(1)} MB saved. Manifest: src/generated/image-manifest.json`,
  );
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
