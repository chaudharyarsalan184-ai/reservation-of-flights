import type { Metadata } from 'next';
import { SITE } from '@/lib/site';
import { OG_SIZE, ogImagePath } from './og';

const BRAND_SUFFIX = ` | ${SITE.name}`;
const MAX_TITLE = 60;
const MAX_DESCRIPTION = 155;

/** Keyword-first title with the brand appended only when it still fits in 60 characters. */
export function fullTitle(title: string): string {
  return title.length + BRAND_SUFFIX.length <= MAX_TITLE
    ? `${title}${BRAND_SUFFIX}`
    : title.slice(0, MAX_TITLE);
}

export function clampDescription(text: string): string {
  if (text.length <= MAX_DESCRIPTION) return text;
  const cut = text.slice(0, MAX_DESCRIPTION - 1);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/**
 * Metadata for an indexable page: title (≤60), description (≤155), self-referencing canonical,
 * Open Graph and Twitter card with the page's 1200x630 JPG share image.
 */
export function pageMetadata({
  title,
  description,
  path,
  type = 'website',
  publishedTime,
  modifiedTime,
}: {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
}): Metadata {
  const t = fullTitle(title);
  const d = clampDescription(description);
  const image = {
    url: ogImagePath(path),
    width: OG_SIZE.width,
    height: OG_SIZE.height,
    alt: title,
    type: 'image/jpeg',
  };
  return {
    title: { absolute: t },
    description: d,
    alternates: { canonical: path },
    openGraph: {
      type,
      url: path,
      siteName: SITE.name,
      locale: 'en_US',
      title: t,
      description: d,
      images: [image],
      ...(type === 'article' ? { publishedTime, modifiedTime } : {}),
    },
    twitter: { card: 'summary_large_image', title: t, description: d, images: [image.url] },
  };
}
