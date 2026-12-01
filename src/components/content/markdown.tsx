import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { ORDERED, groupMarkdown } from '@/lib/markdown';

/**
 * Renders the small markdown subset used in content files: paragraphs, **bold**,
 * [links](/path/ or https://…), "- " bullet lists, "1. " numbered lists and "### " headings.
 * Produces React elements (no dangerouslySetInnerHTML), so content can never inject HTML.
 */

const INLINE = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g;
const LINK = /^\[([^\]]+)\]\(([^)\s]+)\)$/;
const linkClass =
  'font-medium text-link underline decoration-link/30 underline-offset-4 hover:decoration-link';

function inline(text: string, keyPrefix: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    const link = part.match(LINK);
    if (link) {
      const [, label, href] = link;
      return href!.startsWith('/') ? (
        <Link key={key} href={href!} className={linkClass}>
          {label}
        </Link>
      ) : (
        <a key={key} href={href} rel="noopener" className={linkClass}>
          {label}
        </a>
      );
    }
    return part;
  });
}

export function Markdown({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-4 leading-relaxed text-fg', className)}>
      {groupMarkdown(text).map((g, b) => {
        if (g.kind === 'ul') {
          return (
            <ul key={b} className="flex list-disc flex-col gap-2 pl-5 marker:text-primary">
              {g.lines.map((l, i) => (
                <li key={i}>{inline(l.slice(2), `${b}-${i}`)}</li>
              ))}
            </ul>
          );
        }
        if (g.kind === 'ol') {
          return (
            <ol
              key={b}
              className="flex list-decimal flex-col gap-2 pl-5 marker:font-semibold marker:text-primary"
            >
              {g.lines.map((l, i) => (
                <li key={i}>{inline(l.replace(ORDERED, ''), `${b}-${i}`)}</li>
              ))}
            </ol>
          );
        }
        if (g.kind === 'h3') {
          return (
            <h3 key={b} className="mt-2 text-h3">
              {g.lines[0]!.slice(4)}
            </h3>
          );
        }
        return <p key={b}>{inline(g.lines.join(' '), String(b))}</p>;
      })}
    </div>
  );
}
