import Coordinates from '../src/models/Coordinates.js';
import CalculationMethod from '../src/models/CalculationMethod.js';
import SolarTime from '../src/astronomy/SolarTime.js';
import PrayerTimes from '../src/PrayerTimes.js';
import { PolarCircleResolution } from '../src/models/PolarCircleResolution.js';
import {
  addCustomOffsets,
  calculatePrayerDay,
  shiftPrayerDay,
  type PrayerDay,
} from '../src/PrayerDay.js';
import { assert, describe, it, expect } from 'vitest';

describe('calculatePrayerDay', () => {
  const params = CalculationMethod.MuslimWorldLeague();
  const raleigh = new Coordinates(35.7897507, -78.6912485);

  it('returns a valid result with exactly the expected fields for a normal location', () => {
    const result = calculatePrayerDay(
      SolarTime.forDate(new Date(2026, 0, 1), raleigh),
      params,
    );

    assert.isNotNull(result);
    expect(Object.keys(result).sort()).toEqual(
      ['asr', 'dhuhr', 'fajr', 'isha', 'maghrib', 'sunrise', 'sunset'].sort(),
    );
  });

  it('requires the next sunrise even when seasonal twilight would produce valid times', () => {
    // Confirmed with Skyfield/DE440s at -0.94507° east and -0.83333° west.
    const coordinates = new Coordinates(66, 0, 0);
    const date = new Date(2027, 5, 11);
    const solar = SolarTime.forDate(date, coordinates, 10, 0);
    expect(Number.isFinite(solar.sunrise)).toBe(true);
    expect(Number.isFinite(solar.sunset)).toBe(true);
    expect(solar.nextDay().sunrise).toBeNaN();
    const seasonal = CalculationMethod.MoonsightingCommittee();
    seasonal.elevationFromHorizon = { sunrise: 10, sunset: 0 };
    seasonal.polarCircleResolution = PolarCircleResolution.Unresolved;
    expect(calculatePrayerDay(solar, seasonal)).toBeNull();
    expect(new PrayerTimes(coordinates, date, seasonal).isValid).toBe(false);
    seasonal.polarCircleResolution = PolarCircleResolution.AqrabBalad;
    expect(new PrayerTimes(coordinates, date, seasonal).isValid).toBe(true);
  });

  it('returns null during midnight sun even when a polar resolver is configured', () => {
    const arjeplog = new Coordinates(66.7222444, 17.7189);
    const result = calculatePrayerDay(
      SolarTime.forDate(new Date(2020, 5, 21), arjeplog),
      params,
    );

    expect(result).toBeNull();
  });
});

describe('addCustomOffsets', () => {
  const day: PrayerDay = {
    fajr: new Date(0),
    sunrise: new Date(5 * 60_000),
    dhuhr: new Date(10 * 60_000),
    asr: new Date(15 * 60_000),
    sunset: new Date(20 * 60_000),
    maghrib: new Date(20 * 60_000),
    isha: new Date(25 * 60_000),
  };

  it.each([
    { fajr: 1 },
    { sunrise: 1 },
    { dhuhr: 1 },
    { asr: 1 },
    { maghrib: 1 },
    { isha: -1 },
  ])('rejects a gap shortened below five minutes by %j', (offset) => {
    const { adjustments } = CalculationMethod.MuslimWorldLeague();
    expect(addCustomOffsets(day, { ...adjustments, ...offset })).toBeNull();
  });
});

describe('shiftPrayerDay', () => {
  const makeDay = (date: Date): PrayerDay => ({
    fajr: date,
    sunrise: date,
    dhuhr: date,
    asr: date,
    sunset: date,
    maghrib: date,
    isha: date,
  });

  it('returns the same reference when shifting by 0 days', () => {
    const result = makeDay(new Date(Date.UTC(2026, 0, 1, 5, 0, 0)));
    expect(shiftPrayerDay(result, 0)).toBe(result);
  });

  it.each([3, -34])('shifts every field by exactly %i days', (days) => {
    const start = Date.UTC(2026, 0, 1, 5, 30, 15);
    const day = makeDay(new Date(start));
    expect(shiftPrayerDay(day, days)).toEqual(
      makeDay(new Date(start + days * 86400000)),
    );
  });

  it('preserves the relative times of the individual prayers', () => {
    const day = calculatePrayerDay(
      SolarTime.forDate(new Date(2026, 0, 1), new Coordinates(0, 0)),
      CalculationMethod.MuslimWorldLeague(),
    );
    assert.isNotNull(day);
    const shifted = shiftPrayerDay(day, 1);
    for (const prayer of Object.keys(day) as (keyof PrayerDay)[]) {
      expect(shifted[prayer].getTime() - day[prayer].getTime()).toBe(86400000);
    }
  });

  it('shifts by an exact number of days across a DST transition, with no hour drift', () => {
    // 2026-03-08 is when America/New_York springs forward (2:00 AM local ->
    // 3:00 AM local). Running under a DST-observing local timezone here is
    // deliberate: shiftPrayerDay must add exact UTC days regardless
    // of local time, and a buggy implementation using local Date arithmetic
    // would drift by an hour across this boundary.
    const originalTZ = process.env.TZ;
    process.env.TZ = 'America/New_York';
    try {
      const start = Date.UTC(2026, 2, 7, 12, 0, 0); // March 7, 2026 12:00 UTC
      const result = makeDay(new Date(start));

      const shifted = shiftPrayerDay(result, 1);

      expect(shifted.fajr.getTime()).toBe(Date.UTC(2026, 2, 8, 12, 0, 0));
    } finally {
      process.env.TZ = originalTZ;
    }
  });
});
