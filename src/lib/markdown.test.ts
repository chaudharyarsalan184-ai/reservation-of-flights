import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupMarkdown, markdownToText } from './markdown.ts';

test('groups paragraphs, lists and headings', () => {
  const g = groupMarkdown(
    'Intro line one\nline two\n\n- a\n- b\nAfter list\n\n### Head\n1. x\n2. y',
  );
  assert.deepEqual(
    g.map((x) => [x.kind, x.lines.length]),
    [
      ['p', 2],
      ['ul', 2],
      ['p', 1],
      ['h3', 1],
      ['ol', 2],
    ],
  );
});

test('plain-text conversion strips markup', () => {
  assert.equal(markdownToText('**Bold** and [a link](/x/).\n\n- item'), 'Bold and a link. item');
});
