/**
 * Share-image URLs: every page has a 1200x630 JPG at /og/<page path>.jpg
 *   /                               -> /og/home.jpg
 *   /flights/new-york-to-london/    -> /og/flights/new-york-to-london.jpg
 */
export function ogImagePath(pagePath: string): string {
  const trimmed = pagePath.replace(/^\/+|\/+$/g, '');
  return `/og/${trimmed || 'home'}.jpg`;
}

export const OG_SIZE = { width: 1200, height: 630 } as const;
