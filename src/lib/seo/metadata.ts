import type { Metadata } from 'next';
import { SITE } from '@/lib/site';

const BRAND_SUFFIX = ` | ${SITE.name}`;
const MAX_TITLE = 60;
const MAX_DESCRIPTION = 155;

/** Keyword-first title with the brand appended only when it still fits in 60 characters. */
export function pageTitle(title: string): Metadata['title'] {
  return title.length + BRAND_SUFFIX.length <= MAX_TITLE
    ? title
    : { absolute: title.slice(0, MAX_TITLE) };
}

export function clampDescription(text: string): string {
  if (text.length <= MAX_DESCRIPTION) return text;
  const cut = text.slice(0, MAX_DESCRIPTION - 1);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/** Base metadata for an indexable page: title, description and self-referencing canonical. */
export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  return {
    title: pageTitle(title),
    description: clampDescription(description),
    alternates: { canonical: path },
  };
}
