/**
 * Builds src/generated/airports-all.json, the worldwide airport list behind the search
 * autocomplete, from the OurAirports open data files (public domain, https://ourairports.com/data/):
 *
 *   node scripts/airports-dataset.ts <folder containing airports.csv, countries.csv>
 *
 * Keeps every airport with an IATA code and scheduled passenger service (about 4,000).
 * Airports that also exist in content/airport-index.ts take their curated name and city from
 * there, so autocomplete labels match the airport pages.
 *
 * Output rows are compact tuples to keep the lazily loaded chunk small:
 *   [iata, name, city, country, size ('l' | 'm' | 's'), keywords]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AIRPORT_INDEX } from '../content/airport-index.ts';

export type AirportRow = [
  iata: string,
  name: string,
  city: string,
  country: string,
  size: 'l' | 'm' | 's',
  keywords: string,
];

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = process.argv[2] ?? '';
if (!src) {
  console.error('Usage: node scripts/airports-dataset.ts <folder with airports.csv + countries.csv>');
  process.exit(1);
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (c !== '\r') field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function table(file: string): Record<string, string>[] {
  const [header, ...rows] = parseCsv(readFileSync(join(src, file), 'utf8'));
  return rows
    .filter((r) => r.length === header!.length)
    .map((r) => Object.fromEntries(header!.map((h, i) => [h, r[i]!])));
}

const countries = new Map(table('countries.csv').map((c) => [c.code!, c.name!]));
const curated = new Map(AIRPORT_INDEX.map((a) => [a.iata, a]));
const SIZE: Record<string, AirportRow[4]> = {
  large_airport: 'l',
  medium_airport: 'm',
  small_airport: 's',
};

const cleanKeywords = (raw: string, name: string, city: string) =>
  [
    ...new Set(
      raw
        .split(/[,;/]/)
        .map((k) => k.trim())
        // Drop ICAO/GPS style codes, numbers and anything already in the name or city.
        .filter(
          (k) =>
            k.length >= 3 &&
            !/^[A-Z0-9]{4}$/.test(k) &&
            !/\d/.test(k) &&
            !name.toLowerCase().includes(k.toLowerCase()) &&
            !city.toLowerCase().includes(k.toLowerCase()),
        ),
    ),
  ]
    .slice(0, 4)
    .join(', ');

const rows: AirportRow[] = [];
for (const a of table('airports.csv')) {
  const iata = a.iata_code!;
  const size = SIZE[a.type!];
  if (!size || !/^[A-Z]{3}$/.test(iata) || a.scheduled_service !== 'yes') continue;
  const known = curated.get(iata);
  const name = known?.name ?? a.name!.replace(/\s+/g, ' ').trim();
  const city = known?.city ?? (a.municipality || a.name)!.trim();
  const country = known?.country ?? countries.get(a.iso_country!) ?? a.iso_country!;
  rows.push([iata, name, city, country, size, cleanKeywords(a.keywords ?? '', name, city)]);
}
// Curated airports that the dataset lacks (none expected) are still searchable.
for (const a of AIRPORT_INDEX) {
  if (!rows.some((r) => r[0] === a.iata)) rows.push([a.iata, a.name, a.city, a.country, 'l', '']);
}
rows.sort((x, y) => x[0].localeCompare(y[0]));

const out = join(root, 'src', 'generated', 'airports-all.json');
writeFileSync(out, JSON.stringify(rows));
const bySize = rows.reduce<Record<string, number>>((m, r) => ((m[r[4]] = (m[r[4]] ?? 0) + 1), m), {});
console.log(
  `${rows.length} airports (${JSON.stringify(bySize)}), ${(readFileSync(out).length / 1024).toFixed(0)} KB -> ${out}`,
);
