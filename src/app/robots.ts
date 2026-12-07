import type { MetadataRoute } from 'next';
import { serverEnv } from '@/lib/env.server';
import { SITE } from '@/lib/site';

/** Pages with no search value (live results, booking forms, API, internal styleguide). */
const PRIVATE = ['/search/', '/booking/', '/api/', '/design-system/'];

/**
 * AI answer engines and their search crawlers are explicitly allowed (owner decision),
 * with the same private paths blocked. Naming them gives each its own group, so a
 * crawler that only reads its own group still gets the sitemap and the private paths.
 * Staging (ALLOW_INDEXING=false) blocks everything.
 */
const AI_CRAWLERS = [
  // OpenAI (ChatGPT search, training, user-triggered fetches)
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  // Perplexity
  'PerplexityBot',
  'Perplexity-User',
  // Anthropic (Claude)
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  // Google Gemini / AI Overviews grounding, Apple Intelligence
  'Google-Extended',
  'Applebot',
  'Applebot-Extended',
  // Microsoft Copilot uses Bingbot; DuckDuckGo AI answers
  'Bingbot',
  'DuckAssistBot',
  // Meta AI, Amazon (Alexa/Rufus), Mistral, Cohere, You.com, Common Crawl
  'meta-externalagent',
  'Amazonbot',
  'MistralAI-User',
  'cohere-ai',
  'YouBot',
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
  };
}
