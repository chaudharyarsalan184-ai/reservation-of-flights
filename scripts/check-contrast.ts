/**
 * Verifies WCAG 2.2 contrast for the design-token pairs components actually use.
 * Run: npm run check:contrast   (exits 1 on any failure)
 */
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/globals.css', import.meta.url), 'utf8');
const token = (name: string): string => {
  const m = css.match(new RegExp(`--color-${name}:[ ]*(#[0-9a-f]{6})`, 'i'));
  if (!m) throw new Error(`token ${name} not found`);
  return m[1]!;
};

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
};

const W = '#ffffff';
// [label, foreground, background, minimum]
const pairs: [string, string, string, number][] = [
  ['body text on white', token('navy-900'), W, 4.5],
  ['muted text on white', token('ink-600'), W, 4.5],
  ['muted text on subtle bg', token('ink-600'), token('ink-50'), 4.5],
  ['subtle text on white', token('ink-500'), W, 4.5],
  ['link (sky-600) on white', token('sky-600'), W, 4.5],
  ['link on selected pill (sky-50)', token('sky-600'), token('sky-50'), 4.5],
  ['link on subtle bg (ink-50)', token('sky-600'), token('ink-50'), 4.5],
  ['white on primary (sky-500)', W, token('sky-500'), 4.5],
  ['white on CTA (coral-600)', W, token('coral-600'), 4.5],
  ['white on CTA hover (coral-700)', W, token('coral-700'), 4.5],
  ['white on navy band', W, token('navy-900'), 4.5],
  ['navy-100 lead text on band', token('navy-100'), token('navy-900'), 4.5],
  ['sky-300 eyebrow on band', token('sky-300'), token('navy-900'), 4.5],
  ['badge primary (sky-700 on sky-50)', token('sky-700'), token('sky-50'), 4.5],
  ['badge coral (coral-700 on coral-50)', token('coral-700'), token('coral-50'), 4.5],
  ['badge success', token('success-700'), token('success-50'), 4.5],
  ['badge warning', token('warning-600'), token('warning-50'), 4.5],
  ['badge danger', token('danger-700'), token('danger-50'), 4.5],
  ['error text on white', token('danger-600'), W, 4.5],
  ['control border (border-strong = ink-400) on white, non-text', token('ink-400'), W, 3],
  ['control border on subtle bg, non-text', token('ink-400'), token('ink-50'), 3],
  ['dark: control border #5b6f8e on surface #0e1b2e', '#5b6f8e', '#0e1b2e', 3],
  ['dark: muted text #a9b6c9 on surface', '#a9b6c9', '#0e1b2e', 4.5],
  ['dark: navy text on sky-400 primary', token('navy-950'), token('sky-400'), 4.5],
];

let failed = 0;
for (const [label, fg, bg, min] of pairs) {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${r.toFixed(2).padStart(5)}:1  (min ${min})  ${label}`);
}
process.exit(failed ? 1 : 0);
