import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mapSearchResponse, parseDuration, toLocalIso, localDiffMinutes } from './mappers.ts';

const fixture = JSON.parse(
  readFileSync(new URL('./__fixtures__/search-jfk-lhr.json', import.meta.url), 'utf8'),
);

test('maps all three real offers without skipping', () => {
  const { offers, skipped, raw } = mapSearchResponse(fixture);
  assert.equal(offers.length, 3);
  assert.equal(skipped, 0);
  assert.equal(raw.size, 3);
});

test('keeps local wall-clock times (no timezone shift)', () => {
  const [nonstop] = mapSearchResponse(fixture).offers;
  const seg = nonstop!.itineraries[0]!.segments[0]!;
  assert.equal(seg.flightNumber, 'BA 182');
  assert.equal(seg.departLocal, '2027-01-20T23:20');
  assert.equal(seg.arriveLocal, '2027-01-21T11:10');
  assert.equal(nonstop!.itineraries[0]!.durationMinutes, 410); // 6h50, timezone-aware supplier total
  assert.equal(nonstop!.itineraries[0]!.stops, 0);
});

test('computes layovers from same-airport local times', () => {
  const oneStop = mapSearchResponse(fixture).offers[1]!;
  const it = oneStop.itineraries[0]!;
  assert.equal(it.stops, 1);
  assert.equal(it.layovers.length, 1);
  assert.equal(it.layovers[0]!.airport, 'KEF');
  assert.ok(it.layovers[0]!.minutes > 0);
  assert.equal(it.hasAirportChange, false);
});

test('round trip with mixed passengers: totals and per-traveler prices', () => {
  const rt = mapSearchResponse(fixture).offers[2]!;
  assert.equal(rt.itineraries.length, 2);
  assert.equal(rt.price.total, 3546);
  assert.equal(rt.price.currency, 'USD');
  assert.deepEqual(
    rt.price.perTraveler.map((t) => t.type),
    ['ADULT', 'ADULT', 'CHILD', 'HELD_INFANT'],
  );
  assert.ok(Math.abs(rt.price.base + rt.price.taxes - rt.price.total) < 0.01);
});

test('drops malformed offers instead of failing the search', () => {
  const { offers, skipped } = mapSearchResponse({ data: [{ id: 'x' }, ...fixture.data] });
  assert.equal(offers.length, 3);
  assert.equal(skipped, 1);
});

test('helpers', () => {
  assert.equal(parseDuration('34:25'), 2065);
  assert.equal(parseDuration('PT9H5M'), 545);
  assert.equal(parseDuration('garbage'), null);
  assert.equal(toLocalIso('2027-01-20T19:25:00.000+00:00'), '2027-01-20T19:25');
  assert.equal(localDiffMinutes('2027-01-21T23:30', '2027-01-22T01:00'), 90);
});
