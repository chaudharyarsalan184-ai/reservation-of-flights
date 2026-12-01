import { test } from 'node:test';
import assert from 'node:assert/strict';
import { airportDistance, describeTimeDifference, timeDifference } from './geo.ts';

test('great-circle distances match published figures (±0.1%)', () => {
  // Published great-circle distances: JFK-LHR 3,451 mi; LAX-SYD 7,488 mi; JFK-DEL 7,318 mi.
  for (const [a, b, miles] of [
    ['JFK', 'LHR', 3451],
    ['LAX', 'SYD', 7488],
    ['JFK', 'DEL', 7318],
  ] as const) {
    const d = airportDistance(a, b)!;
    assert.ok(Math.abs(d.miles - miles) / miles < 0.001, `${a}-${b}: ${d.miles} vs ${miles}`);
  }
});

test('time differences follow DST rules', () => {
  assert.deepEqual(timeDifference('JFK', 'LHR'), { january: 5, july: 5 });
  assert.deepEqual(timeDifference('JFK', 'DEL'), { january: 10.5, july: 9.5 });
  assert.deepEqual(timeDifference('LAX', 'SYD'), { january: 19, july: 17 });
  assert.equal(describeTimeDifference({ january: 5, july: 5 }), '5 hours ahead');
  assert.equal(
    describeTimeDifference({ january: 10.5, july: 9.5 }),
    '10h 30m ahead in January, 9h 30m ahead in July (daylight saving)',
  );
});

test('unknown airports return null', () => {
  assert.equal(airportDistance('JFK', 'XXX'), null);
});
