import 'server-only';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import manifestJson from '@/generated/image-manifest.json';
import type { ImageSlot } from '@/lib/content/schema';

/**
 * Resolves a content image slot to a real, optimised image (from `npm run images`), or null
 * while the photo has not been supplied yet (pages then show a branded placeholder).
 */
export interface ResolvedImage {
  src: string;
  alt: string;
  width: number;
  height: number;
  blurDataURL: string;
  credit?: string;
}

const manifest = manifestJson as Record<
  string,
  { width: number; height: number; blurDataURL: string }
>;

export function resolveImage(slot?: ImageSlot | null): ResolvedImage | null {
  if (!slot) return null;
  const entry = manifest[slot.src];
  if (!entry) return null;
  if (!existsSync(join(/*turbopackIgnore: true*/ process.cwd(), 'public', slot.src))) return null;
  return {
    src: slot.src,
    alt: slot.alt,
    width: entry.width,
    height: entry.height,
    blurDataURL: entry.blurDataURL,
    credit: slot.credit,
  };
}
