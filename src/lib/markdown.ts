/** Parsing for the content markdown subset (rendered by src/components/content/markdown.tsx). */

export const ORDERED = /^\d+\.\s/;

export type Kind = 'p' | 'ul' | 'ol' | 'h3';
export interface Group {
  kind: Kind;
  lines: string[];
}

const kindOf = (line: string): Kind =>
  line.startsWith('- ') ? 'ul' : ORDERED.test(line) ? 'ol' : line.startsWith('### ') ? 'h3' : 'p';

/** Blank lines separate blocks; inside a block, consecutive lines of the same kind are grouped. */
export function groupMarkdown(text: string): Group[] {
  const groups: Group[] = [];
  for (const block of text.trim().split(/\n\s*\n/)) {
    let current: Group | null = null;
    for (const raw of block.split('\n')) {
      const line = raw.trim();
      if (!line) continue;
      const kind = kindOf(line);
      if (current && current.kind === kind && kind !== 'h3') {
        current.lines.push(line);
      } else {
        current = { kind, lines: [line] };
        groups.push(current);
      }
    }
  }
  return groups;
}

/** Plain-text version (for meta descriptions and JSON-LD answers). */
export function markdownToText(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1')
    .replace(/^(- |\d+\.\s|### )/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}
