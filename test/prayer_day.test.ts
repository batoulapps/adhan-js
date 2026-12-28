import Coordinates from '../src/models/Coordinates.js';
import CalculationMethod from '../src/models/CalculationMethod.js';
import HighLatitudeRule from '../src/models/HighLatitudeRule.js';
import { Rounding } from '../src/models/Rounding.js';
import SolarTime from '../src/astronomy/SolarTime.js';
import PrayerTimes from '../src/PrayerTimes.js';
import { PolarCircleResolution } from '../src/models/PolarCircleResolution.js';
import {
  addCustomOffsets,
  calculatePrayerDay,
  shiftPrayerDay,
  type PrayerDay,
} from '../src/PrayerDay.js';
import { assert, describe, it, expect, vi } from 'vitest';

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

  it('uses the preceding night for Fajr and the following night for Isha on lengthening nights', () => {
    // Reproduces batoulapps/Adhan#119: July 14 and 15, 2027 at 65N, 0E UTC.
    const coordinates = new Coordinates(65, 0, 0);
    const mwl = CalculationMethod.MuslimWorldLeague();
    mwl.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
    mwl.rounding = Rounding.Nearest;

    const july14 = new PrayerTimes(coordinates, new Date(2027, 6, 14), mwl);
    const july15 = new PrayerTimes(coordinates, new Date(2027, 6, 15), mwl);

    expect(july14.isValid).toBe(true);
    expect(july15.isValid).toBe(true);
    expect(july14.isha).toEqual(new Date(Date.UTC(2027, 6, 15, 0, 6)));
    expect(july15.fajr).toEqual(new Date(Date.UTC(2027, 6, 15, 0, 6)));
  });

  it('uses the preceding night for Fajr and the following night for Isha on shortening nights', () => {
    const coordinates = new Coordinates(65, 0, 0);
    const mwl = CalculationMethod.MuslimWorldLeague();
    mwl.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
    mwl.rounding = Rounding.Nearest;

    const may25 = new PrayerTimes(coordinates, new Date(2027, 4, 25), mwl);
    const may26 = new PrayerTimes(coordinates, new Date(2027, 4, 26), mwl);

    expect(may25.isValid).toBe(true);
    expect(may26.isValid).toBe(true);
    expect(may25.isha).toEqual(may26.fajr);
  });

  it('uses consecutive solar nights for Moonsighting Committee one-seventh limits at high latitudes', () => {
    const coordinates = new Coordinates(65, 0, 0);
    const date = new Date(2027, 6, 15);
    const seasonal = CalculationMethod.MoonsightingCommittee();
    seasonal.rounding = Rounding.None;

    const solar = SolarTime.forDate(date, coordinates);
    const prevSunset = solar
      .addingDays(-1)
      .utcDate(solar.addingDays(-1).sunset);
    const todaySunrise = solar.utcDate(solar.sunrise);
    const todaySunset = solar.utcDate(solar.sunset);
    const nextSunrise = solar.nextDay().utcDate(solar.nextDay().sunrise);

    const precedingNight =
      (todaySunrise.getTime() - prevSunset.getTime()) / 1000;
    const followingNight =
      (nextSunrise.getTime() - todaySunset.getTime()) / 1000;

    const day = calculatePrayerDay(solar, seasonal);
    assert.isNotNull(day);
    expect(day.fajr.getTime()).toBe(
      Math.round(todaySunrise.getTime() - (precedingNight / 7) * 1000),
    );
    expect(day.isha.getTime()).toBe(
      Math.round(todaySunset.getTime() + (followingNight / 7) * 1000),
    );
  });

  it('requires the previous sunset only when the calculation uses the preceding night', () => {
    const coordinates = new Coordinates(66, 0, 0);
    const date = new Date(2027, 6, 2);
    const solar = SolarTime.forDate(date, coordinates);
    const prev = solar.addingDays(-1);
    const prevMissingSunset = Object.create(prev) as SolarTime;
    Object.defineProperty(prevMissingSunset, 'sunset', { value: NaN });

    const origAddingDays = solar.addingDays.bind(solar);
    vi.spyOn(solar, 'addingDays').mockImplementation((days: number) =>
      days === -1 ? prevMissingSunset : origAddingDays(days),
    );

    const mwl = CalculationMethod.MuslimWorldLeague();
    mwl.polarCircleResolution = PolarCircleResolution.Unresolved;
    expect(calculatePrayerDay(solar, mwl)).toBeNull();

    const seasonalHigh = CalculationMethod.MoonsightingCommittee();
    seasonalHigh.polarCircleResolution = PolarCircleResolution.Unresolved;
    expect(calculatePrayerDay(solar, seasonalHigh)).toBeNull();

    vi.restoreAllMocks();

    // Below 55 degrees, Moonsighting Committee uses seasonal twilight rather
    // than the preceding night, so a missing previous sunset must not fail it.
    const midCoords = new Coordinates(50, 0, 0);
    const midSolar = SolarTime.forDate(date, midCoords);
    const midPrev = midSolar.addingDays(-1);
    const midPrevMissing = Object.create(midPrev) as SolarTime;
    Object.defineProperty(midPrevMissing, 'sunset', { value: NaN });
    const midOrigAddingDays = midSolar.addingDays.bind(midSolar);
    vi.spyOn(midSolar, 'addingDays').mockImplementation((days: number) =>
      days === -1 ? midPrevMissing : midOrigAddingDays(days),
    );

    const seasonalMid = CalculationMethod.MoonsightingCommittee();
    expect(calculatePrayerDay(midSolar, seasonalMid)).not.toBeNull();
    vi.restoreAllMocks();
  });

  it('uses consecutive solar days across the International Date Line', () => {
    const coordinates = new Coordinates(65, 179.9, 12);
    const mwl = CalculationMethod.MuslimWorldLeague();
    mwl.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
    mwl.rounding = Rounding.Nearest;

    const july14 = new PrayerTimes(coordinates, new Date(2027, 6, 14), mwl);
    const july15 = new PrayerTimes(coordinates, new Date(2027, 6, 15), mwl);

    expect(july14.isValid).toBe(true);
    expect(july15.isValid).toBe(true);
    expect(july14.isha).toEqual(july15.fajr);
  });
});

function makeDay(start: number): PrayerDay {
  const at = (minutes: number) => new Date(start + minutes * 60_000);
  return {
    fajr: at(0),
    sunrise: at(5),
    dhuhr: at(10),
    asr: at(15),
    sunset: at(20),
    maghrib: at(20),
    isha: at(25),
  };
}

describe('addCustomOffsets', () => {
  it.each([
    { fajr: 1 },
    { sunrise: 1 },
    { dhuhr: 1 },
    { asr: 1 },
    { maghrib: 1 },
    { isha: -1 },
  ])('rejects a gap shortened below five minutes by %j', (offset) => {
    const { adjustments } = CalculationMethod.MuslimWorldLeague();
    expect(
      addCustomOffsets(makeDay(0), { ...adjustments, ...offset }),
    ).toBeNull();
  });
});

describe('shiftPrayerDay', () => {
  it('returns the same reference when shifting by 0 days', () => {
    const result = makeDay(Date.UTC(2026, 0, 1, 5));
    expect(shiftPrayerDay(result, 0)).toBe(result);
  });

  it.each([0, 1])('rejects a short gap when shifting by %i days', (days) => {
    const day = makeDay(0);
    day.isha = new Date(day.isha.getTime() - 1);
    expect(shiftPrayerDay(day, days)).toBeNull();
  });

  it('rejects a shift beyond the JavaScript Date range', () => {
    const day = makeDay(0);
    // The last representable instant is exactly 100 million days after the epoch.
    expect(shiftPrayerDay(day, 100_000_000)).toBeNull();
  });

  it.each([3, -34])('shifts every field by exactly %i days', (days) => {
    const start = Date.UTC(2026, 0, 1, 5, 30, 15);
    expect(shiftPrayerDay(makeDay(start), days)).toEqual(
      makeDay(start + days * 86400000),
    );
  });

  it('preserves the relative times of the individual prayers', () => {
    const day = calculatePrayerDay(
      SolarTime.forDate(new Date(2026, 0, 1), new Coordinates(0, 0)),
      CalculationMethod.MuslimWorldLeague(),
    );
    assert.isNotNull(day);
    const shifted = shiftPrayerDay(day, 1);
    assert.isNotNull(shifted);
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
      const shifted = shiftPrayerDay(makeDay(start), 1);
      assert.isNotNull(shifted);

      expect(shifted.fajr.getTime()).toBe(Date.UTC(2026, 2, 8, 12, 0, 0));
    } finally {
      process.env.TZ = originalTZ;
    }
  });
});
