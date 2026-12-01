import type { Thing, WithContext } from 'schema-dts';

type Graph = { '@context': 'https://schema.org'; '@graph': Thing[] };

const BACKSLASH = String.fromCharCode(92);

/**
 * Renders JSON-LD in the server HTML. "<" is escaped so content can never close the
 * script tag early.
 */
export function JsonLd({ data }: { data: WithContext<Thing> | Graph | Thing[] }) {
  const payload = Array.isArray(data) ? { '@context': 'https://schema.org', '@graph': data } : data;
  const json = JSON.stringify(payload).replace(/</g, `${BACKSLASH}u003c`);
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
