/**
 * next/image loader: serves pre-resized WebP files written by scripts/image-sizes.ts at build time
 * (public/img/<width>/<path>.webp) instead of resizing on the server at request time, which took
 * 1-5 s per image on a cache miss and lost its cache on every deploy.
 * `width` is always one of the widths in src/lib/image-sizes.json.
 */
export default function imageLoader({ src, width }: { src: string; width: number }): string {
  if (src.startsWith('/images/') && src.endsWith('.webp')) {
    return `/img/${width}/${src.slice('/images/'.length)}`;
  }
  return src;
}
