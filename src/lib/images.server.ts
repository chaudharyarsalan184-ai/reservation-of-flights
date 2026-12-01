import 'server-only';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** Returns the image only once its file exists in /public; callers show a placeholder otherwise. */
export function imageIfPresent<T extends { src: string }>(image?: T | null): T | null {
  if (!image) return null;
  return existsSync(join(process.cwd(), 'public', image.src)) ? image : null;
}
