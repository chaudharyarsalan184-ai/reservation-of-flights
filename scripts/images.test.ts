import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateName } from './images.ts';

test('accepts descriptive, lowercase, hyphenated names in known folders', () => {
  assert.deepEqual(validateName('destinations/paris/eiffel-tower-paris-at-sunset.jpg'), []);
  assert.deepEqual(validateName('airports/del/indira-gandhi-airport-terminal-3.png'), []);
  assert.deepEqual(validateName('deals/last-minute-flights-to-dubai.webp'), []);
});

test('rejects camera names, hashes, capitals, unknown folders and unsupported types', () => {
  assert.ok(validateName('destinations/paris/IMG_1234.jpg').length);
  assert.ok(validateName('destinations/paris/dsc-0042.jpg').length);
  assert.ok(validateName('destinations/paris/3f9a8b7c6d5e4f3a.jpg').length);
  assert.ok(validateName('destinations/Paris/eiffel-tower.jpg').length);
  assert.ok(validateName('random/eiffel-tower.jpg').length);
  assert.ok(validateName('destinations/paris/eiffel.jpg').length);
  assert.ok(validateName('destinations/paris/eiffel-tower.gif').length);
});
