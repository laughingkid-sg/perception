import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clampDistance, findNextStation, stations } from '../src/stations.ts';

test('the route contains 22 ordered water stops', () => {
  assert.deepEqual(stations.map(({ distanceTenths }) => distanceTenths), [
    23, 46, 57, 70, 94, 117, 129, 154, 178, 196, 220, 237, 257, 270, 294, 318, 340, 353, 362, 382, 400, 410,
  ]);
  assert.ok(stations.every(({ fuels }) => fuels.includes('water')));
});

test('finds matching fuel and calculates the remaining distance in tenths', () => {
  assert.equal(findNextStation(10, 'isotonic')?.remainingTenths, 17);
  assert.equal(findNextStation(10, 'sugarDrinks')?.distanceTenths, 196);
  assert.equal(findNextStation(10, 'banana')?.distanceTenths, 129);
  assert.equal(findNextStation(10, 'gels')?.distanceTenths, 154);
  assert.equal(findNextStation(10, 'iceChips')?.distanceTenths, 220);
});

test('skips exact matches and returns no stop after the last match', () => {
  assert.equal(findNextStation(22, 'iceChips')?.distanceTenths, 382);
  assert.equal(findNextStation(40, 'water')?.distanceTenths, 410);
  assert.equal(findNextStation(41, 'water'), undefined);
});

test('bounds the distance counter from zero to 42 km', () => {
  assert.equal(clampDistance(-1), 0);
  assert.equal(clampDistance(20), 20);
  assert.equal(clampDistance(43), 42);
});
