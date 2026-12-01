import type { MetadataRoute } from 'next';
import { serverEnv } from '@/lib/env.server';
import { SITE } from '@/lib/site';

const PRIVATE = ['/search/', '/booking/', '/api/', '/design-system/'];

/**
 * AI answer engines and their search crawlers are explicitly allowed (owner decision),
 * with the same private paths blocked. Staging (ALLOW_INDEXING != true) blocks everything.
 */
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'Perplexity-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
];

export default function robots(): MetadataRoute.Robots {
  if (!serverEnv.allowIndexing) {
    return { rules: [{ userAgent: '*', disallow: '/' }] };
  }
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE },
      { userAgent: AI_CRAWLERS, allow: '/', disallow: PRIVATE },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
