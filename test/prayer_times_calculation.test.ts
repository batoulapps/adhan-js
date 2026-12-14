import Coordinates from '../src/Coordinates.js';
import CalculationMethod from '../src/CalculationMethod.js';
import {
  computePrayerTimesForDay,
  shiftPrayerTimesByDays,
  PrayerTimesResult,
} from '../src/PrayerTimesCalculation.js';
import { describe, it, expect } from 'vitest';

describe('computePrayerTimesForDay', () => {
  const params = CalculationMethod.MuslimWorldLeague();
  // Not resolution-aware: this function never looks at polarCircleResolution.
  const raleigh = new Coordinates(35.7897507, -78.6912485);

  it('returns a valid result with exactly the expected fields for a normal location', () => {
    const result = computePrayerTimesForDay(
      raleigh,
      new Date(2026, 0, 1),
      params,
    );

    expect(result.isValid).toBe(true);
    expect(Object.keys(result).sort()).toEqual(
      [
        'asr',
        'dhuhr',
        'fajr',
        'isValid',
        'isha',
        'maghrib',
        'sunrise',
        'sunset',
      ].sort(),
    );
  });

  it('applies rounding and method adjustments before the ordering guard', () => {
    // Tromso, 2026-12-10. Unadjusted, this module's own solar calculations put
    // dhuhr at 10:50:21Z and asr at 10:55:29Z: 5.13 minutes apart, so the schedule
    // passes on the raw times. Moonsighting Committee then applies its documented
    // +5 minute dhuhr adjustment (see CalculationMethod.MoonsightingCommittee),
    // which leaves the two prayers 8 seconds apart. The adjusted times are what a
    // caller receives, so the guard has to reject them: a schedule where there is
    // no time to say the adhan and pray between dhuhr and asr is not a schedule.
    const coordinates = new Coordinates(66.5, 15.6);
    const date = new Date(Date.UTC(2026, 11, 10, 12, 0, 0));

    const withoutDhuhrAdjustment = CalculationMethod.MoonsightingCommittee();
    withoutDhuhrAdjustment.methodAdjustments = {
      ...withoutDhuhrAdjustment.methodAdjustments,
      dhuhr: 0,
    };
    const unadjusted = computePrayerTimesForDay(
      coordinates,
      date,
      withoutDhuhrAdjustment,
    );
    expect(unadjusted.isValid).toBe(true);
    if (unadjusted.isValid) {
      expect(unadjusted.dhuhr.toISOString()).toBe('2026-12-10T10:50:00.000Z');
      expect(unadjusted.asr.toISOString()).toBe('2026-12-10T10:55:00.000Z');
    }

    const adjusted = computePrayerTimesForDay(
      coordinates,
      date,
      CalculationMethod.MoonsightingCommittee(),
    );
    expect(adjusted.isValid).toBe(false);
  });

  it('returns the adjusted times it validated, at least the minimum gap apart', () => {
    // Raleigh, 2026-01-01, Moonsighting Committee: the +5 dhuhr and +3 maghrib
    // adjustments are large enough to be visible, and the day is ordinary enough
    // that the adjusted schedule must still be valid. What comes back is the
    // adjusted schedule the guard approved, not the raw one.
    const moonsighting = CalculationMethod.MoonsightingCommittee();
    const adjusted = computePrayerTimesForDay(raleigh, new Date(2026, 0, 1), moonsighting);
    expect(adjusted.isValid).toBe(true);
    if (!adjusted.isValid) {
      return;
    }

    const bare = CalculationMethod.MoonsightingCommittee();
    bare.methodAdjustments = { ...bare.methodAdjustments, dhuhr: 0, maghrib: 0 };
    const raw = computePrayerTimesForDay(raleigh, new Date(2026, 0, 1), bare);
    expect(raw.isValid).toBe(true);
    if (!raw.isValid) {
      return;
    }

    expect(adjusted.dhuhr.getTime() - raw.dhuhr.getTime()).toBe(5 * 60 * 1000);
    expect(adjusted.maghrib.getTime() - raw.maghrib.getTime()).toBe(3 * 60 * 1000);

    const sequence = [
      adjusted.fajr,
      adjusted.sunrise,
      adjusted.dhuhr,
      adjusted.asr,
      adjusted.maghrib,
      adjusted.isha,
    ];
    for (let i = 1; i < sequence.length; i += 1) {
      expect(sequence[i].getTime() - sequence[i - 1].getTime()).toBeGreaterThanOrEqual(
        5 * 60 * 1000,
      );
    }
  });

  it('returns exactly { isValid: false } with no other fields when times cannot be computed', () => {
    // Arjeplog, Sweden during midnight sun: no resolver configured, so this
    // stays unresolved and must fail.
    const arjeplog = new Coordinates(66.7222444, 17.7189);
    const result = computePrayerTimesForDay(
      arjeplog,
      new Date(2020, 5, 21),
      params,
    );

    expect(result.isValid).toBe(false);
    expect(Object.keys(result)).toEqual(['isValid']);
  });
});

describe('shiftPrayerTimesByDays', () => {
  const makeValidResult = (date: Date): PrayerTimesResult => ({
    isValid: true,
    fajr: date,
    sunrise: date,
    dhuhr: date,
    asr: date,
    sunset: date,
    maghrib: date,
    isha: date,
  });

  it('returns the same reference when shifting by 0 days', () => {
    const result = makeValidResult(new Date(Date.UTC(2026, 0, 1, 5, 0, 0)));
    expect(shiftPrayerTimesByDays(result, 0)).toBe(result);
  });

  it('returns the same reference for an invalid result regardless of the shift', () => {
    const result: PrayerTimesResult = { isValid: false };
    expect(shiftPrayerTimesByDays(result, 5)).toBe(result);
    expect(shiftPrayerTimesByDays(result, -5)).toBe(result);
  });

  it('shifts every field forward by exactly N days', () => {
    const start = Date.UTC(2026, 0, 1, 5, 30, 15);
    const result = makeValidResult(new Date(start));

    const shifted = shiftPrayerTimesByDays(result, 3);

    expect(shifted.isValid).toBe(true);
    if (shifted.isValid) {
      expect(shifted.fajr.getTime()).toBe(start + 3 * 86400 * 1000);
      expect(shifted.isha.getTime()).toBe(start + 3 * 86400 * 1000);
    }
  });

  it('shifts every field backward by exactly N days', () => {
    const start = Date.UTC(2026, 6, 25, 22, 0, 0);
    const result = makeValidResult(new Date(start));

    const shifted = shiftPrayerTimesByDays(result, -34);

    expect(shifted.isValid).toBe(true);
    if (shifted.isValid) {
      expect(shifted.dhuhr.getTime()).toBe(start - 34 * 86400 * 1000);
    }
  });

  it('shifts by an exact number of days across a DST transition, with no hour drift', () => {
    // 2026-03-08 is when America/New_York springs forward (2:00 AM local ->
    // 3:00 AM local). Running under a DST-observing local timezone here is
    // deliberate: shiftPrayerTimesByDays must add exact UTC days regardless
    // of local time, and a buggy implementation using local Date arithmetic
    // (e.g. dateByAddingDays) would drift by an hour across this boundary.
    const originalTZ = process.env.TZ;
    process.env.TZ = 'America/New_York';
    try {
      const start = Date.UTC(2026, 2, 7, 12, 0, 0); // March 7, 2026 12:00 UTC
      const result = makeValidResult(new Date(start));

      const shifted = shiftPrayerTimesByDays(result, 1);

      expect(shifted.isValid).toBe(true);
      if (shifted.isValid) {
        expect(shifted.fajr.getTime()).toBe(Date.UTC(2026, 2, 8, 12, 0, 0));
      }
    } finally {
      process.env.TZ = originalTZ;
    }
  });
});
