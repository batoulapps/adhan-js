// Polar circle, date line, and input validation tests

import { afterEach, describe, expect, it, mock, spyOn, test } from 'bun:test';

import moment from 'moment-timezone';

import SolarTime from '../src/astronomy/solarTime.js';
import CalculationMethod from '../src/models/calculationMethod.js';
import Coordinates from '../src/models/coordinates.js';
import HighLatitudeRule from '../src/models/highLatitudeRule.js';
import { Madhab } from '../src/models/madhab.js';
import * as polarCircleResolver from '../src/models/polarCircleResolution.js';
import { Rounding } from '../src/models/rounding.js';
import PrayerTimes from '../src/prayerTimes.js';
import qibla from '../src/qibla.js';
import SunnahTimes from '../src/sunnahTimes.js';
import { dateByAddingSeconds, isValidDate } from '../src/utils/dateUtils.js';
import type { ValueOf } from '../src/utils/typeUtils.js';

describe('Polar circle resolution cases', () => {
  const prayersToCheck = ['fajr', 'sunrise', 'maghrib', 'isha'] as const;
  const regularDate = new Date(2020, 4, 15, 20, 0, 0, 0);
  const dateAffectedByPolarNight = new Date(2020, 11, 21, 20, 0, 0, 0);
  const dateAffectedByMidnightSun = new Date(2020, 5, 21, 20, 0, 0, 0);
  const regularCoordinates = new Coordinates(31.947351, 35.227163);
  const ArjeplogSweden = new Coordinates(66.7222444, 17.7189);
  const AmundsenScottAntarctic = new Coordinates(-84.996, 0.01013);
  const unresolvedParams = CalculationMethod.MuslimWorldLeague();
  unresolvedParams.polarCircleResolution =
    polarCircleResolver.PolarCircleResolution.Unresolved;
  const aqrabBaladParams = CalculationMethod.MuslimWorldLeague();
  aqrabBaladParams.polarCircleResolution =
    polarCircleResolver.PolarCircleResolution.AqrabBalad;
  const aqrabYaumParams = CalculationMethod.MuslimWorldLeague();
  aqrabYaumParams.polarCircleResolution =
    polarCircleResolver.PolarCircleResolution.AqrabYaum;

  // AqrabYaum must relabel borrowed solar geometry to the requested date so currentPrayer()/nextPrayer() use the right day; check Dhuhr's date since ordering alone cannot detect a wrong day
  const expectDhuhrOnRequestedDate = (
    prayersTimes: PrayerTimes,
    date: Date,
  ) => {
    expect(prayersTimes.dhuhr.getUTCFullYear()).toBe(date.getFullYear());
    expect(prayersTimes.dhuhr.getUTCMonth()).toBe(date.getMonth());
    expect(prayersTimes.dhuhr.getUTCDate()).toBe(date.getDate());
  };

  describe('Regular computation', () => {
    afterEach(() => {
      mock.restore();
    });

    // No substitute search runs when the requested date and latitude already work
    it('does not search for a different date or latitude when unresolved', () => {
      const byDate = spyOn(SolarTime.prototype, 'addingDays');
      const byLatitude = spyOn(SolarTime.prototype, 'atLatitude');
      const times = new PrayerTimes(
        ArjeplogSweden,
        dateAffectedByMidnightSun,
        unresolvedParams,
      );

      expect(times.isValid).toBe(false);
      expect(byDate).not.toHaveBeenCalled();
      expect(byLatitude).not.toHaveBeenCalled();
    });

    it.each([aqrabBaladParams, aqrabYaumParams])(
      'skips $polarCircleResolution when the requested day is valid',
      (params) => {
        const resolve = spyOn(polarCircleResolver, 'resolvePolarCircle');
        const polar = new PrayerTimes(ArjeplogSweden, regularDate, params);
        const regular = new PrayerTimes(
          regularCoordinates,
          dateAffectedByPolarNight,
          params,
        );

        expect(polar.isValid).toBe(true);
        expect(regular.isValid).toBe(true);
        expect(resolve).not.toHaveBeenCalled();
      },
    );
  });

  describe('Midnight Sun case', () => {
    it('should fail to compute targeted prayer times with the "unresolved" resolver', () => {
      const prayersTimes = new PrayerTimes(
        ArjeplogSweden,
        dateAffectedByMidnightSun,
        unresolvedParams,
      );

      expect(prayersTimes.isValid).toBe(false);
      prayersToCheck.forEach((prayerName) => {
        expect(isValidDate(prayersTimes[prayerName])).toBe(false);
      });
    });

    it('should succeed in computing all prayers times with the "aqrabBalad" resolver', () => {
      const prayersTimes = new PrayerTimes(
        ArjeplogSweden,
        dateAffectedByMidnightSun,
        aqrabBaladParams,
      );

      // AqrabBalad borrows the nearest valid latitude to keep every prayer valid
      expect(prayersTimes.isValid).toBe(true);
      prayersToCheck.forEach((prayerName) => {
        expect(isValidDate(prayersTimes[prayerName])).toBe(true);
      });
    });

    it('should succeed in computing all prayers times with the "aqrabYaum" resolver', () => {
      const prayersTimes = new PrayerTimes(
        ArjeplogSweden,
        dateAffectedByMidnightSun,
        aqrabYaumParams,
      );

      expect(prayersTimes.isValid).toBe(true);
      prayersToCheck.forEach((prayerName) => {
        expect(isValidDate(prayersTimes[prayerName])).toBe(true);
      });
      expectDhuhrOnRequestedDate(prayersTimes, dateAffectedByMidnightSun);
    });
  });

  describe('Polar Night case', () => {
    it('should fail to compute targeted prayer times with the "unresolved" resolver', () => {
      const prayersTimes = new PrayerTimes(
        AmundsenScottAntarctic,
        dateAffectedByPolarNight,
        unresolvedParams,
      );

      expect(prayersTimes.isValid).toBe(false);
      prayersToCheck.forEach((prayerName) => {
        expect(isValidDate(prayersTimes[prayerName])).toBe(false);
      });
    });

    it('should succeed in computing all prayers times with the "aqrabBalad" resolver', () => {
      const prayersTimes = new PrayerTimes(
        AmundsenScottAntarctic,
        dateAffectedByPolarNight,
        aqrabBaladParams,
      );

      expect(prayersTimes.isValid).toBe(true);
      prayersToCheck.forEach((prayerName) => {
        expect(isValidDate(prayersTimes[prayerName])).toBe(true);
      });
    });

    it('should succeed in computing all prayers times with the "aqrabYaum" resolver', () => {
      const prayersTimes = new PrayerTimes(
        AmundsenScottAntarctic,
        dateAffectedByPolarNight,
        aqrabYaumParams,
      );

      expect(prayersTimes.isValid).toBe(true);
      prayersToCheck.forEach((prayerName) => {
        expect(isValidDate(prayersTimes[prayerName])).toBe(true);
      });
      expectDhuhrOnRequestedDate(prayersTimes, dateAffectedByPolarNight);
    });

    test('calculating times for the polar circle', () => {
      const coordinates = new Coordinates(66.7222444, 17.7189);
      const params = CalculationMethod.MuslimWorldLeague();
      params.polarCircleResolution =
        polarCircleResolver.PolarCircleResolution.AqrabYaum;
      params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
      const date = new Date(2020, 5, 21);

      // The Sun neither rises nor sets from June 3 to July 8, 2020 (JPL DE440), so times come from the closest day outside that period
      const p = new PrayerTimes(coordinates, date, params);
      expect(
        moment(p.fajr).tz('Europe/Stockholm').format('MMMM DD, YYYY h:mm A'),
      ).toBe('June 21, 2020 1:09 AM');
      expect(
        moment(p.sunrise).tz('Europe/Stockholm').format('MMMM DD, YYYY h:mm A'),
      ).toBe('June 21, 2020 1:19 AM');
      expect(
        moment(p.dhuhr).tz('Europe/Stockholm').format('MMMM DD, YYYY h:mm A'),
      ).toBe('June 21, 2020 12:55 PM');
      expect(
        moment(p.asr).tz('Europe/Stockholm').format('MMMM DD, YYYY h:mm A'),
      ).toBe('June 21, 2020 5:49 PM');
      expect(
        moment(p.maghrib).tz('Europe/Stockholm').format('MMMM DD, YYYY h:mm A'),
      ).toBe('June 22, 2020 12:20 AM');
      expect(
        moment(p.isha).tz('Europe/Stockholm').format('MMMM DD, YYYY h:mm A'),
      ).toBe('June 22, 2020 12:30 AM');
    });
  });
});

test('AqrabYaum resolution produces ordered prayer times when sun cannot reach Asr altitude at 67N in January', () => {
  const coordinates = new Coordinates(67.37800510772394, -67.26246475893095);
  const params = CalculationMethod.MuslimWorldLeague();
  params.polarCircleResolution =
    polarCircleResolver.PolarCircleResolution.AqrabYaum;

  for (let day = 2; day <= 8; day++) {
    const date = new Date(2026, 0, day);
    const p = new PrayerTimes(coordinates, date, params);
    expect(p.fajr.getTime()).toBeLessThan(p.sunrise.getTime());
    expect(p.sunrise.getTime()).toBeLessThan(p.dhuhr.getTime());
    expect(p.dhuhr.getTime()).toBeLessThan(p.asr.getTime());
    expect(p.asr.getTime()).toBeLessThan(p.maghrib.getTime());
    expect(p.maghrib.getTime()).toBeLessThan(p.isha.getTime());
  }
});

test('prayer times are ordered when sun barely clears the Asr altitude threshold at 67N without polar resolution', () => {
  const coordinates = new Coordinates(67.37800510772394, -67.26246475893095);
  const params = CalculationMethod.MuslimWorldLeague();
  params.polarCircleResolution =
    polarCircleResolver.PolarCircleResolution.Unresolved;

  const date = new Date(2026, 0, 9);
  const p = new PrayerTimes(coordinates, date, params);
  expect(p.fajr.getTime()).toBeLessThan(p.sunrise.getTime());
  expect(p.sunrise.getTime()).toBeLessThan(p.dhuhr.getTime());
  expect(p.dhuhr.getTime()).toBeLessThan(p.asr.getTime());
  expect(p.asr.getTime()).toBeLessThan(p.maghrib.getTime());
  expect(p.maghrib.getTime()).toBeLessThan(p.isha.getTime());
});

test('asr is NaN when sun cannot reach the required altitude at 67N in early January', () => {
  const coordinates = new Coordinates(67.37800510772394, -67.26246475893095);
  const params = CalculationMethod.MuslimWorldLeague();
  params.polarCircleResolution =
    polarCircleResolver.PolarCircleResolution.Unresolved;

  const date = new Date(2026, 0, 5);
  const p = new PrayerTimes(coordinates, date, params);
  expect(isNaN(p.asr.getTime())).toBe(true);
});

test('isha falls back to the high latitude rule when the sun does not reach the isha angle', () => {
  // The Sun does not reach 15° below the horizon (JPL DE440), so Isha uses the seventh of the night, not a spurious 15° time 32 minutes earlier
  const coordinates = new Coordinates(61.2181, -149.9003);
  const params = CalculationMethod.NorthAmerica();
  params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  const p = new PrayerTimes(coordinates, new Date(2025, 3, 26), params);
  expect(p.isha.toISOString()).toBe('2025-04-27T07:02:00.000Z');
});

test('asr uses the solar declination at transit', () => {
  // Reference times satisfy cot(a) = shadowLength + tan(|latitude - declination at transit|) with JPL DE440; Toronto transit is ~17.5h after 0h UT, so 0h UT declination shifted Asr by ~65s
  const coordinates = new Coordinates(43.6532, -79.3832);
  const cases: [Date, ValueOf<typeof Madhab>, string][] = [
    // Declination increasing: the 0h UT declination made Asr late
    [new Date(2023, 1, 13), Madhab.Shafi, '2023-02-13T20:18:55.092Z'],
    // Declination decreasing: the 0h UT declination made Asr early
    [new Date(2023, 9, 15), Madhab.Hanafi, '2023-10-15T20:49:20.706Z'],
  ];
  cases.forEach(([date, madhab, reference]) => {
    const params = CalculationMethod.MuslimWorldLeague();
    params.madhab = madhab;
    params.rounding = Rounding.None;
    const p = new PrayerTimes(coordinates, date, params);
    const errorSeconds =
      (p.asr.getTime() - new Date(reference).getTime()) / 1000;
    expect(Math.abs(errorSeconds)).toBeLessThan(5);
  });
});

test("isValid is false when a resolver is configured but resolution still can't find valid times", () => {
  // A misconfigured ishaInterval below the 5 minute minimum gap makes maghrib and isha collide everywhere, so neither AqrabYaum nor AqrabBalad can find a substitute
  const coordinates = new Coordinates(70, 10);
  const date = new Date(2026, 0, 1);

  const aqrabYaumParams = CalculationMethod.MuslimWorldLeague();
  aqrabYaumParams.polarCircleResolution =
    polarCircleResolver.PolarCircleResolution.AqrabYaum;
  aqrabYaumParams.ishaInterval = 1;
  const p1 = new PrayerTimes(coordinates, date, aqrabYaumParams);
  expect(p1.isValid).toBe(false);

  const aqrabBaladParams = CalculationMethod.MuslimWorldLeague();
  aqrabBaladParams.polarCircleResolution =
    polarCircleResolver.PolarCircleResolution.AqrabBalad;
  aqrabBaladParams.ishaInterval = 1;
  const p2 = new PrayerTimes(coordinates, date, aqrabBaladParams);
  expect(p2.isValid).toBe(false);
});

test('asr is ordered correctly at 86N on 2025-03-11 with AqrabYaum', () => {
  const coordinates = new Coordinates(86.0, -165.0);
  const params = CalculationMethod.MuslimWorldLeague();
  params.polarCircleResolution =
    polarCircleResolver.PolarCircleResolution.AqrabYaum;
  const date = new Date(2025, 2, 11);
  const p = new PrayerTimes(coordinates, date, params);
  expect(p.dhuhr.getTime()).toBeLessThan(p.asr.getTime());
  expect(p.asr.getTime()).toBeLessThan(p.maghrib.getTime());
});

test('asr is ordered correctly at 69.8N on 2025-11-07 with AqrabYaum', () => {
  const coordinates = new Coordinates(69.8, -178.0);
  const params = CalculationMethod.MuslimWorldLeague();
  params.polarCircleResolution =
    polarCircleResolver.PolarCircleResolution.AqrabYaum;
  const date = new Date(2025, 10, 7);
  const p = new PrayerTimes(coordinates, date, params);
  expect(p.dhuhr.getTime()).toBeLessThan(p.asr.getTime());
  expect(p.asr.getTime()).toBeLessThan(p.maghrib.getTime());
});

test('calculating prayer times near the International Date Line', () => {
  // Near 177.24°E the approximateTransit bug put solar transit just before UTC midnight, shifting prayer times by a day; verify their order
  const params = CalculationMethod.MuslimWorldLeague();
  params.madhab = Madhab.Shafi;
  params.highLatitudeRule = HighLatitudeRule.TwilightAngle;

  const date = new Date(2025, 11, 1); // Dec 1, 2025

  const p1 = new PrayerTimes(
    new Coordinates(42.74674252600066, 177.2401196144623),
    date,
    params,
  );
  expect(p1.fajr.getTime()).toBeLessThan(p1.sunrise.getTime());
  expect(p1.sunrise.getTime()).toBeLessThan(p1.dhuhr.getTime());
  expect(p1.dhuhr.getTime()).toBeLessThan(p1.asr.getTime());
  expect(p1.asr.getTime()).toBeLessThan(p1.maghrib.getTime());
  expect(p1.maghrib.getTime()).toBeLessThan(p1.isha.getTime());

  const p2 = new PrayerTimes(
    new Coordinates(47.082209457885355, 177.24642294208638),
    date,
    params,
  );
  expect(p2.fajr.getTime()).toBeLessThan(p2.sunrise.getTime());
  expect(p2.sunrise.getTime()).toBeLessThan(p2.dhuhr.getTime());
  expect(p2.dhuhr.getTime()).toBeLessThan(p2.asr.getTime());
  expect(p2.asr.getTime()).toBeLessThan(p2.maghrib.getTime());
  expect(p2.maghrib.getTime()).toBeLessThan(p2.isha.getTime());
});

describe('Input validation', () => {
  const date = new Date(2024, 2, 20);
  const prayerNames = [
    'fajr',
    'sunrise',
    'dhuhr',
    'asr',
    'sunset',
    'maghrib',
    'isha',
  ] as const;
  const resolutions = Object.values(polarCircleResolver.PolarCircleResolution);

  const expectInvalid = (prayerTimes: PrayerTimes) => {
    expect(prayerTimes.isValid).toBe(false);
    for (const prayerName of prayerNames) {
      expect(isValidDate(prayerTimes[prayerName])).toBe(false);
    }
  };

  // Every polar resolution mode must reject invalid coordinates and dates
  describe.each(resolutions)('with %s', (resolution) => {
    const params = CalculationMethod.MuslimWorldLeague();
    params.polarCircleResolution = resolution;

    it.each([
      [90.1, 0],
      [-90.1, 0],
      [NaN, 0],
      [Infinity, 0],
      [-Infinity, 0],
      [21.4225, NaN],
      [21.4225, Infinity],
      [21.4225, -Infinity],
    ])('returns invalid times for coordinates (%s, %s)', (lat, lng) => {
      expectInvalid(new PrayerTimes(new Coordinates(lat, lng), date, params));
    });

    it('wraps longitude before resolving midnight sun', () => {
      const solstice = new Date(2020, 5, 21);
      const actual = new PrayerTimes(
        new Coordinates(70, 999),
        solstice,
        params,
      );
      const expected = new PrayerTimes(
        new Coordinates(70, -81),
        solstice,
        params,
      );
      if (resolution === polarCircleResolver.PolarCircleResolution.Unresolved) {
        expectInvalid(actual);
        expectInvalid(expected);
      } else {
        expect(actual.isValid).toBe(true);
        for (const name of prayerNames)
          expect(actual[name]).toEqual(expected[name]);
      }
    });

    it('returns invalid times for an invalid date', () => {
      expectInvalid(
        new PrayerTimes(
          new Coordinates(21.4225, 39.8262),
          new Date(NaN),
          params,
        ),
      );
    });
  });

  // The poles themselves are valid even when nearby days need polar resolution
  it('accepts latitudes at the poles', () => {
    const params = CalculationMethod.MuslimWorldLeague();
    for (const lat of [90, -90]) {
      const prayerTimes = new PrayerTimes(
        new Coordinates(lat, 0),
        date,
        params,
      );
      expect(prayerTimes.isValid).toBe(true);
    }
  });

  it.each([
    [181, -179],
    [-181, 179],
    [-190, 170],
    [200, -160],
    [360, 0],
    [-720, 0],
    [540, 180],
    [-540, -180],
    [1080.25, 0.25],
  ])('wraps longitude %s to %s', (input, normalized) => {
    const params = CalculationMethod.MuslimWorldLeague();
    const testDate = new Date(2027, 10, 12);
    for (const offset of [undefined, 12]) {
      const wrapped = new Coordinates(0, input, offset);
      const canonical = new Coordinates(0, normalized, offset);
      expect(wrapped.longitude).toBe(normalized);
      expect(qibla(wrapped)).toBe(qibla(canonical));
      const actual = new PrayerTimes(wrapped, testDate, params);
      const expected = new PrayerTimes(canonical, testDate, params);
      expect(actual.isValid).toBe(true);
      for (const name of prayerNames)
        expect(actual[name]).toEqual(expected[name]);
      expect(new SunnahTimes(actual)).toEqual(new SunnahTimes(expected));
    }
  });

  it('normalizes reassigned and plain-object longitudes before calculating local noon and Qibla', () => {
    const params = CalculationMethod.MuslimWorldLeague();
    const canonical = new Coordinates(0, 170);
    const expected = new PrayerTimes(canonical, date, params);
    const changed = new Coordinates(0, 0);
    changed.longitude = -190;
    for (const coords of [changed, { latitude: 0, longitude: 360_000_170 }]) {
      const actual = new PrayerTimes(coords, date, params);
      for (const name of prayerNames)
        expect(actual[name]).toEqual(expected[name]);
      expect(qibla(coords)).toBe(qibla(canonical));
    }
  });

  // Longitude sign selects the mean-time day at ±180 unless an offset fixes it
  it('uses opposite mean-time dates at ±180 unless the same offset is supplied', () => {
    const params = CalculationMethod.MuslimWorldLeague();
    const times = (longitude: number, offset?: number) =>
      new PrayerTimes(
        new Coordinates(21.4225, longitude, offset),
        date,
        params,
      );
    expect(times(180).isValid).toBe(true);
    expect(times(-180).isValid).toBe(true);
    expect(times(-180).dhuhr.getTime()).toBeGreaterThan(
      times(180).dhuhr.getTime() + 23 * 3600000,
    );
    const east = times(180, 12);
    const west = times(-180, 12);
    for (const key of prayerNames) expect(east[key]).toEqual(west[key]);
  });
});

describe('utcOffset near the International Date Line', () => {
  const date = new Date(2027, 10, 12);
  const format = (time: Date, zone: string) =>
    moment(time).tz(zone).format('YYYY-MM-DD h:mm A');

  test('Kiritimati keeps UTC+14 through the following night', () => {
    const p = new PrayerTimes(
      new Coordinates(1.8721, -157.4278, 14),
      date,
      CalculationMethod.MuslimWorldLeague(),
    );
    const zone = 'Pacific/Kiritimati';
    expect(format(p.fajr, zone)).toBe('2027-11-12 5:01 AM');
    expect(format(p.dhuhr, zone)).toBe('2027-11-12 12:15 PM');
    expect(format(p.isha, zone)).toBe('2027-11-12 7:23 PM');
    expect(format(new SunnahTimes(p).lastThirdOfTheNight, zone)).toBe(
      '2027-11-13 1:26 AM',
    );
  });

  // Fractional UTC offsets shift the local day across the date line
  test.each([
    [12.75, new Date(2027, 5, 21), '2027-06-21 12:34 PM'],
    [13.75, date, '2027-11-12 1:16 PM'],
  ] as const)('Chatham Islands at UTC+%s', (offset, day, expected) => {
    const p = new PrayerTimes(
      new Coordinates(-43.95, -176.55, offset),
      day,
      CalculationMethod.MuslimWorldLeague(),
    );
    expect(format(p.dhuhr, 'Pacific/Chatham')).toBe(expected);
  });

  test.each([
    [
      'Pacific/Apia',
      new Coordinates(-13.83, -171.76, -10),
      new Date(2011, 11, 29),
      '2011-12-31 2:27 AM',
    ],
    [
      'Pacific/Kwajalein',
      new Coordinates(9.09, 167.33, 11),
      new Date(1969, 8, 30),
      '1969-09-30 1:54 AM',
    ],
  ] as const)(
    'follows the next transit across a date change in %s',
    (zone, coordinates, day, expected) => {
      const p = new PrayerTimes(
        coordinates,
        day,
        CalculationMethod.MuslimWorldLeague(),
      );
      expect(format(new SunnahTimes(p).lastThirdOfTheNight, zone)).toBe(
        expected,
      );
    },
  );

  // Wrangel Island substitutes resolve today and tomorrow independently
  test.each([
    [
      polarCircleResolver.PolarCircleResolution.AqrabBalad,
      65.73,
      0,
      '2027-12-21 11:56 AM',
      '2027-12-22 1:25 AM',
    ],
    [
      polarCircleResolver.PolarCircleResolution.AqrabYaum,
      71.23,
      -37,
      '2027-12-21 11:43 AM',
      '2027-12-22 1:31 AM',
    ],
  ] as const)(
    'Wrangel Island resolves today and tomorrow independently with %s',
    (resolution, latitude, offset, noon, lastThird) => {
      const params = CalculationMethod.MuslimWorldLeague();
      params.polarCircleResolution = resolution;
      const p = new PrayerTimes(
        new Coordinates(71.23, -179.4, 12),
        new Date(2027, 11, 21),
        params,
      );
      const substituteParams = CalculationMethod.MuslimWorldLeague();
      substituteParams.polarCircleResolution =
        polarCircleResolver.PolarCircleResolution.Unresolved;
      const substitute = new PrayerTimes(
        new Coordinates(latitude, -179.4, 12),
        new Date(2027, 11, 21 + offset),
        substituteParams,
      );
      expect(substitute.isValid).toBe(true);
      for (const key of [
        'fajr',
        'sunrise',
        'dhuhr',
        'asr',
        'sunset',
        'maghrib',
        'isha',
      ] as const) {
        expect(p[key]).toEqual(
          dateByAddingSeconds(substitute[key], -offset * 86400),
        );
      }
      expect(format(p.dhuhr, 'Etc/GMT-12')).toBe(noon);

      // For AqrabYaum the next day uses a future substitute, unlike today
      expect(format(new SunnahTimes(p).lastThirdOfTheNight, 'Etc/GMT-12')).toBe(
        lastThird,
      );
    },
  );

  // Explicit offsets east and west of the date line keep the requested local day
  test('returns the requested local day east of 180° on UTC+13', () => {
    const p = new PrayerTimes(
      new Coordinates(-21.1368, -175.2011, 13),
      date,
      CalculationMethod.MuslimWorldLeague(),
    );
    expect(format(p.fajr, 'Pacific/Tongatapu')).toBe('2027-11-12 4:33 AM');
    expect(format(p.dhuhr, 'Pacific/Tongatapu')).toBe('2027-11-12 12:26 PM');
    expect(format(p.isha, 'Pacific/Tongatapu')).toBe('2027-11-12 8:12 PM');
  });

  test('returns the requested local day west of 180° on UTC-10', () => {
    const p = new PrayerTimes(
      new Coordinates(52.72, 174.11, -10),
      date,
      CalculationMethod.MuslimWorldLeague(),
    );
    expect(format(p.fajr, 'America/Adak')).toBe('2027-11-12 7:41 AM');
    expect(format(p.dhuhr, 'America/Adak')).toBe('2027-11-12 2:09 PM');
    expect(format(p.isha, 'America/Adak')).toBe('2027-11-12 8:27 PM');
  });

  test('does not change times where the longitude already gives the right day', () => {
    const params = CalculationMethod.MuslimWorldLeague();
    const withOffset = new PrayerTimes(
      new Coordinates(-14.28, -170.7, -11),
      date,
      params,
    );
    const withoutOffset = new PrayerTimes(
      new Coordinates(-14.28, -170.7),
      date,
      params,
    );
    expect(withOffset.dhuhr).toEqual(withoutOffset.dhuhr);
    expect(format(withOffset.dhuhr, 'Pacific/Pago_Pago')).toBe(
      '2027-11-12 12:08 PM',
    );
  });

  test('carries the offset into Sunnah times', () => {
    const p = new PrayerTimes(
      new Coordinates(-21.1368, -175.2011, 13),
      date,
      CalculationMethod.MuslimWorldLeague(),
    );
    expect(
      format(new SunnahTimes(p).middleOfTheNight, 'Pacific/Tongatapu'),
    ).toBe('2027-11-12 11:45 PM');
  });

  test.each([NaN, Infinity, 14.5, -12.5])(
    'returns invalid times for a utcOffset of %s',
    (utcOffset) => {
      const p = new PrayerTimes(
        new Coordinates(0, 0, utcOffset),
        date,
        CalculationMethod.MuslimWorldLeague(),
      );
      expect(p.isValid).toBe(false);
    },
  );

  test('keeps the requested date when the offset is far from solar time', () => {
    // Solar noon at 179°E is just before midnight UTC
    const p = new PrayerTimes(
      new Coordinates(0, 179, 0),
      date,
      CalculationMethod.MuslimWorldLeague(),
    );
    expect(format(p.dhuhr, 'UTC')).toBe('2027-11-12 11:49 PM');
  });

  test('uses the next transit for the next day when the offset is far from solar time', () => {
    // Solar noon is ~12 hours from local noon, so the nearest transit can be on either side; the next day should still use the next transit
    const coordinates = new Coordinates(0, 179, 0);
    const params = CalculationMethod.MuslimWorldLeague();
    const lastThird = (day: Date) =>
      format(
        new SunnahTimes(new PrayerTimes(coordinates, day, params))
          .lastThirdOfTheNight,
        'UTC',
      );
    expect(lastThird(new Date(2027, 11, 16))).toBe('2027-12-17 1:08 PM');
    expect(lastThird(new Date(2027, 11, 17))).toBe('2027-12-18 1:09 PM');
    expect(lastThird(new Date(2027, 8, 13))).toBe('2027-09-13 1:13 PM');
  });

  test('uses the transit nearest local noon when both are about half a day away', () => {
    // Transits on Sep 13 at 05:59:59 UTC and Sep 14 at 05:59:38 UTC are both ~12 hours from local noon, with the second 23 seconds closer
    const params = CalculationMethod.UmmAlQura();
    params.rounding = Rounding.None;
    const p = new PrayerTimes(
      new Coordinates(0, 89.025, -6),
      new Date(2027, 8, 13),
      params,
    );
    expect(p.dhuhr.toISOString()).toBe('2027-09-14T05:59:38.000Z');
  });

  // Negative 180 without an offset defaults west of the date line
  test('treats -180 without an offset as west of the date line', () => {
    const params = CalculationMethod.MuslimWorldLeague();
    const minus180 = new PrayerTimes(new Coordinates(0, -180), date, params);
    const minus179 = new PrayerTimes(
      new Coordinates(0, -179.999),
      date,
      params,
    );
    expect(minus180.dhuhr).toEqual(minus179.dhuhr);
    expect(format(minus180.dhuhr, 'Etc/GMT+12')).toBe('2027-11-12 11:45 AM');
  });
});
