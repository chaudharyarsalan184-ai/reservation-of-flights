import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AIRPORT_INDEX } from '../../content/airport-index.ts';
import {
  AIRLINES,
  AIRPORTS,
  CITIES,
  CONTINENTS,
  COUNTRIES,
  DEAL_CATEGORIES,
  ROUTES,
  getCity,
  getCountry,
  urls,
} from './catalog.ts';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const knownIata = new Set(AIRPORT_INDEX.map((a) => a.iata));

const unique = (label: string, values: string[]) => {
  const dupes = values.filter((v, i) => values.indexOf(v) !== i);
  assert.deepEqual(dupes, [], `duplicate ${label}`);
};

test('slugs are lowercase-hyphenated and unique', () => {
  for (const [label, list] of Object.entries({
    CONTINENTS,
    COUNTRIES,
    CITIES,
    AIRPORTS,
    ROUTES,
    AIRLINES,
    DEAL_CATEGORIES,
  })) {
    const slugs = list.map((x) => x.slug);
    unique(label, slugs);
    for (const s of slugs) assert.match(s, SLUG, `${label}: ${s}`);
  }
});

test('catalog counts match the published site', () => {
  assert.equal(ROUTES.length, 77);
  assert.equal(AIRPORTS.length, 15);
  assert.equal(CONTINENTS.length, 5);
  assert.equal(COUNTRIES.length, 22);
  assert.equal(CITIES.length, 39);
  assert.equal(DEAL_CATEGORIES.length, 6);
  assert.equal(AIRLINES.length, 10);
});

test('hierarchy references resolve', () => {
  for (const c of COUNTRIES)
    assert.ok(
      CONTINENTS.some((x) => x.slug === c.continent),
      c.slug,
    );
  for (const c of CITIES) assert.ok(getCountry(c.country), `${c.slug} -> ${c.country}`);
  for (const c of CONTINENTS)
    assert.ok(
      COUNTRIES.some((x) => x.continent === c.slug),
      `${c.slug} has no countries`,
    );
  for (const c of COUNTRIES)
    assert.ok(
      CITIES.some((x) => x.country === c.slug),
      `${c.slug} has no cities`,
    );
});

test('routes use known cities and airports belonging to them', () => {
  for (const r of ROUTES) {
    assert.equal(r.slug, `${r.from}-to-${r.to}`);
    const from = getCity(r.from);
    const to = getCity(r.to);
    assert.ok(from && to, r.slug);
    assert.ok(
      from.airports.includes(r.fromIata),
      `${r.slug}: ${r.fromIata} not a ${r.from} airport`,
    );
    assert.ok(to.airports.includes(r.toIata), `${r.slug}: ${r.toIata} not a ${r.to} airport`);
    assert.ok(knownIata.has(r.fromIata) && knownIata.has(r.toIata), r.slug);
  }
});

test('airport slugs end with their IATA code and exist in the index', () => {
  for (const a of AIRPORTS) {
    assert.ok(a.slug.endsWith(`-${a.iata.toLowerCase()}`), a.slug);
    assert.ok(knownIata.has(a.iata), a.iata);
  }
});

test('legacy redirect targets exist in the catalog', () => {
  for (const [city, expected] of [
    ['london', '/destinations/europe/united-kingdom/london/'],
    ['paris', '/destinations/europe/france/paris/'],
    ['tokyo', '/destinations/asia/japan/tokyo/'],
    ['cancun', '/destinations/north-america/mexico/cancun/'],
    ['san-juan', '/destinations/north-america/puerto-rico/san-juan/'],
  ] as const) {
    assert.equal(urls.city(city), expected);
  }
});

test('every URL ends with a slash', () => {
  for (const c of CITIES) assert.ok(urls.city(c.slug).endsWith('/'));
  for (const c of COUNTRIES) assert.ok(urls.country(c.slug).endsWith('/'));
});
