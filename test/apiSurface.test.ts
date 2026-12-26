// Verify the public API surface exported from the package entry point

import { expect, test } from 'bun:test';

import pkg from '../package.json' with { type: 'json' };
import * as adhan from '../src/adhan.js';

// Exported names are semver-contractual and must change only in a major release
const PUBLIC_EXPORTS = [
  'CalculationMethod',
  'CalculationParameters',
  'Coordinates',
  'HighLatitudeRule',
  'Madhab',
  'PolarCircleResolution',
  'Prayer',
  'PrayerTimes',
  'Qibla',
  'Rounding',
  'Shafaq',
  'SunnahTimes',
];

test('exposes exactly the documented public API', () => {
  expect(Object.keys(adhan).sort()).toEqual([...PUBLIC_EXPORTS].sort());
});

test('package entrypoints match the built artifacts', () => {
  expect(pkg.main).toBe('lib/cjs/adhan.js');
  expect(pkg.module).toBe('lib/esm/adhan.js');
  expect(pkg.types).toBe('lib/types/adhan.d.ts');
  expect(pkg.exports['.']).toEqual({
    types: './lib/types/adhan.d.ts',
    import: './lib/esm/adhan.js',
    require: './lib/cjs/adhan.js',
  });
});
