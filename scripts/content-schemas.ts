/** Writes content/schemas/<type>.schema.json from the zod schemas (editor autocomplete). */
import { mkdirSync, writeFileSync } from 'node:fs';
import { z } from 'zod';
import { CONTENT_TYPES } from '../src/lib/content/schema.ts';

const dir = new URL('../content/schemas/', import.meta.url);
mkdirSync(dir, { recursive: true });
for (const [type, schema] of Object.entries(CONTENT_TYPES)) {
  const json = z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' });
  writeFileSync(new URL(`${type}.schema.json`, dir), JSON.stringify(json, null, 2) + '\n');
  console.log(`content/schemas/${type}.schema.json`);
}
