import Coordinates from '../src/models/Coordinates.js';
import CalculationMethod from '../src/models/CalculationMethod.js';
import SolarTime from '../src/astronomy/SolarTime.js';
import type CalculationParameters from '../src/models/CalculationParameters.js';
import { calculatePrayerDay } from '../src/PrayerDay.js';
import {
  PolarCircleResolution,
  resolvePolarCircle,
} from '../src/models/PolarCircleResolution.js';
import { assert, describe, it, expect, vi } from 'vitest';

// A misconfigured ishaInterval (< the 5 minute minimum gap) makes maghrib and
// isha collide everywhere, at any latitude or date - including the equator.
// This is used below to force AqrabBalad to search all the way down to (and
// including) the equator without ever finding a valid candidate.
const impossibleParameters = (
  resolution: CalculationParameters['polarCircleResolution'] = PolarCircleResolution.AqrabBalad,
) => {
  const params = CalculationMethod.MuslimWorldLeague();
  params.ishaInterval = 1;
  params.polarCircleResolution = resolution;
  return params;
};

describe('resolvePolarCircle: AqrabBalad equator boundary', () => {
  it('sanity check: the impossible params are actually invalid at the equator directly', () => {
    const result = calculatePrayerDay(
      SolarTime.forDate(new Date(2026, 0, 1), new Coordinates(0, 0)),
      impossibleParameters(),
    );
    expect(result).toBeNull();
  });

  it('searches all the way to the equator and returns null rather than stopping early', () => {
    const resolved = resolvePolarCircle(
      SolarTime.forDate(new Date(2026, 0, 1), new Coordinates(70, 10)),
      impossibleParameters(),
    );
    expect(resolved).toBeNull();
  });

  it.each([0.3, -0.3])(
    'clamps the first step from %s to the equator',
    (latitude) => {
      const solar = SolarTime.forDate(
        new Date(2026, 0, 1),
        new Coordinates(latitude, 10),
      );
      const visit = vi.spyOn(solar, 'atLatitude');
      expect(resolvePolarCircle(solar, impossibleParameters())).toBeNull();
      expect(visit).toHaveBeenCalledTimes(1);
      expect(visit.mock.calls[0][0] === 0).toBe(true);
    },
  );

  it.each([Infinity, -Infinity, 91, NaN])(
    'rejects an invalid search latitude of %s before stepping',
    (latitude) => {
      const solar = SolarTime.forDate(
        new Date(2026, 0, 1),
        new Coordinates(latitude, 10),
      );
      const visit = vi.spyOn(solar, 'atLatitude').mockImplementation(() => {
        throw new Error('invalid latitude reached the polar search');
      });
      expect(resolvePolarCircle(solar, impossibleParameters())).toBeNull();
      expect(visit).not.toHaveBeenCalled();
    },
  );

  it('still resolves normally for a real polar location with valid parameters', () => {
    const resolved = resolvePolarCircle(
      SolarTime.forDate(
        new Date(2020, 11, 21), // polar night
        new Coordinates(-84.996, 0.01013), // Amundsen-Scott South Pole Station
      ),
      CalculationMethod.MuslimWorldLeague(),
    );
    assert.isNotNull(resolved);
    expect(resolved.fajr.getTime()).toBeLessThan(resolved.sunrise.getTime());
  });
});

describe('resolvePolarCircle: AqrabYaum exhaustion', () => {
  it('returns null when no day of the year produces valid times', () => {
    const solar = SolarTime.forDate(
      new Date(2026, 0, 1),
      new Coordinates(70, 10),
    );
    const visit = vi.spyOn(solar, 'addingDays');
    const resolved = resolvePolarCircle(
      solar,
      impossibleParameters(PolarCircleResolution.AqrabYaum),
    );
    expect(resolved).toBeNull();
    expect(visit.mock.calls).toHaveLength(366);
    expect(visit.mock.calls.slice(0, 4)).toEqual([[1], [-1], [2], [-2]]);
    expect(visit.mock.calls.slice(-2)).toEqual([[183], [-183]]);
  });
});

describe('resolvePolarCircle: Unresolved', () => {
  it('returns null without searching', () => {
    const params = CalculationMethod.MuslimWorldLeague();
    params.polarCircleResolution = PolarCircleResolution.Unresolved;
    const solar = SolarTime.forDate(
      new Date(2026, 0, 1),
      new Coordinates(70, 10),
    );
    const byDate = vi.spyOn(solar, 'addingDays');
    const byLatitude = vi.spyOn(solar, 'atLatitude');
    expect(resolvePolarCircle(solar, params)).toBeNull();
    expect(byDate).not.toHaveBeenCalled();
    expect(byLatitude).not.toHaveBeenCalled();
  });
});
