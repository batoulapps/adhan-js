// Verify minimum gaps and prayer time ordering under polar fallbacks

import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';

import {
  CalculationMethod,
  Coordinates,
  HighLatitudeRule,
  PolarCircleResolution,
  PrayerTimes,
  Rounding,
} from '../src/adhan.js';
import * as polarCircle from '../src/models/polarCircleResolution.js';
import { hasMinimumGap } from '../src/prayerDay.js';

// Minimum five-minute gap validation between consecutive prayer times
describe('hasMinimumGap', () => {
  const gap = 5 * 60_000;

  const t = (offsetMs: number) => new Date(1_000_000_000_000 + offsetMs);
  const invalid = new Date(NaN);

  it('returns true when b is exactly five minutes after a', () => {
    expect(hasMinimumGap(t(0), t(gap))).toBe(true);
  });

  it('returns true when b is more than five minutes after a', () => {
    expect(hasMinimumGap(t(0), t(gap + 1))).toBe(true);
  });

  it('returns false when b is less than five minutes after a', () => {
    expect(hasMinimumGap(t(0), t(gap - 1))).toBe(false);
  });

  it('returns false when b equals a', () => {
    expect(hasMinimumGap(t(0), t(0))).toBe(false);
  });

  it('returns false when b is before a', () => {
    expect(hasMinimumGap(t(gap), t(0))).toBe(false);
  });

  it('returns false when a is invalid', () => {
    expect(hasMinimumGap(invalid, t(0))).toBe(false);
  });

  it('returns false when b is invalid', () => {
    expect(hasMinimumGap(t(0), invalid)).toBe(false);
  });

  it('returns false when both are invalid', () => {
    expect(hasMinimumGap(invalid, invalid)).toBe(false);
  });
});

describe('prayer time ordering', () => {
  it('accounts for the Moonsighting Committee Dhuhr adjustment when selecting a substitute', () => {
    const times = new PrayerTimes(
      new Coordinates(69.6492, 18.9553), // Tromsø
      new Date(2026, 11, 10),
      CalculationMethod.MoonsightingCommittee(),
    );

    expect(times.isValid).toBe(true);
    expect(times.asr.getTime() - times.dhuhr.getTime()).toBeGreaterThanOrEqual(
      5 * 60_000,
    );
  });

  it('accepts a five-minute gap after rounding but never uses a custom offset to qualify a day', () => {
    const coordinates = new Coordinates(66, 0, 0);
    const date = new Date(2026, 11, 17);
    const params = CalculationMethod.MuslimWorldLeague();
    params.polarCircleResolution = PolarCircleResolution.Unresolved;

    const times = new PrayerTimes(coordinates, date, params);
    expect(times.asr.getTime() - times.dhuhr.getTime()).toBe(5 * 60_000);

    params.rounding = Rounding.None;
    expect(new PrayerTimes(coordinates, date, params).isValid).toBe(false);
    params.adjustments.dhuhr = -1;
    expect(new PrayerTimes(coordinates, date, params).isValid).toBe(false);
  });

  it('rejects a four-minute gap after method and custom Maghrib adjustments', () => {
    const params = CalculationMethod.MoonsightingCommittee();
    params.ishaInterval = 10;

    // The method already adds three minutes to Maghrib
    params.adjustments.maghrib = 3;
    const times = new PrayerTimes(
      new Coordinates(0, 0),
      new Date(2026, 0, 1),
      params,
    );
    expect(times.isValid).toBe(false);
  });

  describe.each(Object.values(PolarCircleResolution))('%s', (resolution) => {
    const coordinates = new Coordinates(66, 0, 0);
    const date = new Date(2027, 5, 9);

    afterEach(() => {
      mock.restore();
    });

    function timesWithOffset(minutes: number) {
      const params = CalculationMethod.MuslimWorldLeague();
      params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
      params.polarCircleResolution = resolution;
      params.adjustments.maghrib = minutes;
      return new PrayerTimes(coordinates, date, params);
    }

    it.each([0, 3])(
      'accepts Maghrib +%i minutes on the original day',
      (minutes) => {
        const times = timesWithOffset(minutes);
        expect(times.isValid).toBe(true);
        expect(times.maghrib).toEqual(
          new Date(Date.UTC(2027, 5, 9, 23, 29 + minutes)),
        );
        expect(times.isha).toEqual(new Date(Date.UTC(2027, 5, 9, 23, 37)));
      },
    );

    it.each([4, 8, 10])(
      'rejects Maghrib +%i minutes without polar fallback',
      (minutes) => {
        const resolve = spyOn(polarCircle, 'resolvePolarCircle');
        const times = timesWithOffset(minutes);
        expect(resolve).not.toHaveBeenCalled();
        expect(times.isValid).toBe(false);
        expect(times.maghrib.getTime()).toBeNaN();
        expect(times.isha.getTime()).toBeNaN();
      },
    );
  });

  // Custom offsets apply once to the first polar substitute
  it.each([PolarCircleResolution.AqrabBalad, PolarCircleResolution.AqrabYaum])(
    'applies custom offsets once to the first %s substitute without rounding again',
    (resolution) => {
      const coordinates = new Coordinates(66, 0, 0);
      const date = new Date(2027, 5, 12);
      const params = CalculationMethod.MuslimWorldLeague();
      params.polarCircleResolution = PolarCircleResolution.Unresolved;
      expect(new PrayerTimes(coordinates, date, params).isValid).toBe(false);

      params.polarCircleResolution = resolution;
      const base = new PrayerTimes(coordinates, date, params);
      expect(base.isValid).toBe(true);
      params.adjustments.maghrib = 0.5;
      const adjusted = new PrayerTimes(coordinates, date, params);
      expect(adjusted.maghrib.getTime() - base.maghrib.getTime()).toBe(30_000);
      expect(adjusted.sunset).toEqual(base.sunset);

      // Large custom offsets still invalidate the adjusted day
      params.adjustments.maghrib = 10;
      expect(new PrayerTimes(coordinates, date, params).isValid).toBe(false);
    },
  );
});
