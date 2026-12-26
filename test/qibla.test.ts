// Verify Qibla bearings across global locations

import { expect, test } from 'bun:test';

import Coordinates from '../src/models/coordinates.js';
import qibla from '../src/qibla.js';

// Qibla bearings for North American cities
test('finding Qibla in North America', () => {
  const washingtonDC = new Coordinates(38.9072, -77.0369);
  expect(qibla(washingtonDC)).toBeCloseTo(56.56, 3);

  const nyc = new Coordinates(40.7128, -74.0059);
  expect(qibla(nyc)).toBeCloseTo(58.4817, 3);

  const sanFrancisco = new Coordinates(37.7749, -122.4194);
  expect(qibla(sanFrancisco)).toBeCloseTo(18.8438, 3);

  const anchorage = new Coordinates(61.2181, -149.9003);
  expect(qibla(anchorage)).toBeCloseTo(350.883, 3);
});

test('finding Qibla in the South Pacific', () => {
  const sydney = new Coordinates(-33.8688, 151.2093);
  expect(qibla(sydney)).toBeCloseTo(277.4996, 3);

  const auckland = new Coordinates(-36.8485, 174.7633);
  expect(qibla(auckland)).toBeCloseTo(261.197, 3);
});

test('finding Qibla in Europe', () => {
  const london = new Coordinates(51.5074, -0.1278);
  expect(qibla(london)).toBeCloseTo(118.987, 3);

  const paris = new Coordinates(48.8566, 2.3522);
  expect(qibla(paris)).toBeCloseTo(119.163, 3);

  const oslo = new Coordinates(59.9139, 10.7522);
  expect(qibla(oslo)).toBeCloseTo(139.0278, 3);
});

// Qibla bearings for Asian cities
test('finding Qibla in Asia', () => {
  const islamabad = new Coordinates(33.7294, 73.0931);
  expect(qibla(islamabad)).toBeCloseTo(255.882, 3);

  const tokyo = new Coordinates(35.6895, 139.6917);
  expect(qibla(tokyo)).toBeCloseTo(293.021, 3);
});
