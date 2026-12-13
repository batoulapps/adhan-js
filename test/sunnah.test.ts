import moment from 'moment-timezone';
import CalculationMethod from '../src/CalculationMethod.js';
import CalculationParameters from '../src/CalculationParameters.js';
import { dateByAddingSeconds, roundedMinute } from '../src/DateUtils.js';
import Coordinates from '../src/Coordinates.js';
import HighLatitudeRule from '../src/HighLatitudeRule.js';
import { PolarCircleResolution } from '../src/PolarCircleResolution.js';
import PrayerTimes from '../src/PrayerTimes.js';
import { Rounding } from '../src/Rounding.js';
import SunnahTimes from '../src/SunnahTimes.js';
import SolarTime from '../src/SolarTime.js';
import { expect, test, vi } from 'vitest';

test('getting sunnah times for the New York timezone', () => {
  const coords = new Coordinates(35.775, -78.6336);
  const params = CalculationMethod.NorthAmerica();

  const date1 = new Date(2015, 6, 12);
  const p1 = new PrayerTimes(coords, date1, params);
  expect(
    moment(p1.maghrib).tz('America/New_York').format('M/D/YY, h:mm A'),
  ).toBe('7/12/15, 8:32 PM');

  const date2 = new Date(2015, 6, 13);
  const p2 = new PrayerTimes(coords, date2, params);
  expect(moment(p2.fajr).tz('America/New_York').format('M/D/YY, h:mm A')).toBe(
    '7/13/15, 4:43 AM',
  );

  const sunnah = new SunnahTimes(p1);
  expect(sunnah.isValid).toBe(true);
  expect(
    moment(sunnah.middleOfTheNight)
      .tz('America/New_York')
      .format('M/D/YY, h:mm A'),
  ).toBe('7/13/15, 12:38 AM');
  expect(
    moment(sunnah.lastThirdOfTheNight)
      .tz('America/New_York')
      .format('M/D/YY, h:mm A'),
  ).toBe('7/13/15, 1:59 AM');
});

test('getting sunnah times for the London timezone', () => {
  const coords = new Coordinates(51.5074, -0.1278);
  const params = CalculationMethod.MoonsightingCommittee();

  const date1 = new Date(2016, 11, 31);
  const p1 = new PrayerTimes(coords, date1, params);
  expect(moment(p1.maghrib).tz('Europe/London').format('M/D/YY, h:mm A')).toBe(
    '12/31/16, 4:04 PM',
  );

  const date2 = new Date(2017, 0, 1);
  const p2 = new PrayerTimes(coords, date2, params);
  expect(moment(p2.fajr).tz('Europe/London').format('M/D/YY, h:mm A')).toBe(
    '1/1/17, 6:25 AM',
  );

  const sunnah = new SunnahTimes(p1);
  expect(
    moment(sunnah.middleOfTheNight)
      .tz('Europe/London')
      .format('M/D/YY, h:mm A'),
  ).toBe('12/31/16, 11:15 PM');
  expect(
    moment(sunnah.lastThirdOfTheNight)
      .tz('Europe/London')
      .format('M/D/YY, h:mm A'),
  ).toBe('1/1/17, 1:38 AM');
});

test('getting sunnah times for the Oslo timezone', () => {
  const coords = new Coordinates(59.9094, 10.7349);
  const params = CalculationMethod.MuslimWorldLeague();
  params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;

  const date1 = new Date(2016, 6, 1);
  const p1 = new PrayerTimes(coords, date1, params);
  expect(moment(p1.maghrib).tz('Europe/Oslo').format('M/D/YY, h:mm A')).toBe(
    '7/1/16, 10:41 PM',
  );

  const date2 = new Date(2016, 6, 2);
  const p2 = new PrayerTimes(coords, date2, params);
  expect(moment(p2.fajr).tz('Europe/Oslo').format('M/D/YY, h:mm A')).toBe(
    '7/2/16, 1:20 AM',
  );

  const sunnah = new SunnahTimes(p1);
  expect(
    moment(sunnah.middleOfTheNight).tz('Europe/Oslo').format('M/D/YY, h:mm A'),
  ).toBe('7/2/16, 12:01 AM');
  expect(
    moment(sunnah.lastThirdOfTheNight)
      .tz('Europe/Oslo')
      .format('M/D/YY, h:mm A'),
  ).toBe('7/2/16, 12:27 AM');
});

test('getting sunnah times for US DST change', () => {
  const coords = new Coordinates(37.7749, -122.4194);
  const params = CalculationMethod.NorthAmerica();

  const date1 = new Date(2017, 2, 11);
  const p1 = new PrayerTimes(coords, date1, params);
  expect(
    moment(p1.fajr).tz('America/Los_Angeles').format('M/D/YY, h:mm A'),
  ).toBe('3/11/17, 5:14 AM');
  expect(
    moment(p1.maghrib).tz('America/Los_Angeles').format('M/D/YY, h:mm A'),
  ).toBe('3/11/17, 6:13 PM');

  const date2 = new Date(2017, 2, 12);
  const p2 = new PrayerTimes(coords, date2, params);
  expect(
    moment(p2.fajr).tz('America/Los_Angeles').format('M/D/YY, h:mm A'),
  ).toBe('3/12/17, 6:13 AM');
  expect(
    moment(p2.maghrib).tz('America/Los_Angeles').format('M/D/YY, h:mm A'),
  ).toBe('3/12/17, 7:14 PM');

  const sunnah = new SunnahTimes(p1);
  expect(
    moment(sunnah.middleOfTheNight)
      .tz('America/Los_Angeles')
      .format('M/D/YY, h:mm A'),
  ).toBe('3/11/17, 11:43 PM');
  expect(
    moment(sunnah.lastThirdOfTheNight)
      .tz('America/Los_Angeles')
      .format('M/D/YY, h:mm A'),
  ).toBe('3/12/17, 1:33 AM');
});

test('getting sunnah times for Europe DST change', () => {
  const coords = new Coordinates(48.8566, 2.3522);
  const params = CalculationMethod.MuslimWorldLeague();
  params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;

  const date1 = new Date(2015, 9, 24);
  const p1 = new PrayerTimes(coords, date1, params);
  expect(moment(p1.fajr).tz('Europe/Paris').format('M/D/YY, h:mm A')).toBe(
    '10/24/15, 6:38 AM',
  );
  expect(moment(p1.maghrib).tz('Europe/Paris').format('M/D/YY, h:mm A')).toBe(
    '10/24/15, 6:45 PM',
  );

  const date2 = new Date(2015, 9, 25);
  const p2 = new PrayerTimes(coords, date2, params);
  expect(moment(p2.fajr).tz('Europe/Paris').format('M/D/YY, h:mm A')).toBe(
    '10/25/15, 5:40 AM',
  );
  expect(moment(p2.maghrib).tz('Europe/Paris').format('M/D/YY, h:mm A')).toBe(
    '10/25/15, 5:43 PM',
  );

  const sunnah = new SunnahTimes(p1);
  expect(
    moment(sunnah.middleOfTheNight).tz('Europe/Paris').format('M/D/YY, h:mm A'),
  ).toBe('10/25/15, 12:43 AM');
  expect(
    moment(sunnah.lastThirdOfTheNight)
      .tz('Europe/Paris')
      .format('M/D/YY, h:mm A'),
  ).toBe('10/25/15, 2:42 AM');
});

test('isValid is false when the underlying PrayerTimes is itself invalid', () => {
  const coords = new Coordinates(66.7222444, 17.7189); // Arjeplog, Sweden
  const params = CalculationMethod.MuslimWorldLeague();
  params.polarCircleResolution = PolarCircleResolution.Unresolved;

  const prayerTimes = new PrayerTimes(
    coords,
    new Date(2020, 5, 21), // midnight sun
    params,
  );
  expect(prayerTimes.isValid).toBe(false);

  const sunnah = new SunnahTimes(prayerTimes);
  expect(sunnah.isValid).toBe(false);
});

test("isValid is false when today's PrayerTimes is valid but tomorrow's independently fails to resolve", () => {
  // Skyfield/DE440s confirms the Sun rises on June 3 but does not set.
  // June 2 needs only that sunrise. Sunnah times need a valid June 3.
  const coords = new Coordinates(66.7222444, 17.7189); // Arjeplog, Sweden
  const params = CalculationMethod.MuslimWorldLeague();
  params.polarCircleResolution = PolarCircleResolution.Unresolved;

  const date = new Date(2020, 5, 2);
  const tomorrow = SolarTime.forDate(date, coords).nextDay();
  expect(Number.isFinite(tomorrow.sunrise)).toBe(true);
  expect(tomorrow.sunset).toBeNaN();
  expect(new PrayerTimes(coords, new Date(2020, 5, 3), params).isValid).toBe(
    false,
  );
  const prayerTimes = new PrayerTimes(coords, date, params);
  expect(prayerTimes.isValid).toBe(true);

  const sunnah = new SunnahTimes(prayerTimes);
  expect(sunnah.isValid).toBe(false);
});

test.each(['UTC', 'Pacific/Apia'])(
  'seasonal twilight uses the observer date on a %s host',
  (zone) => {
    // Pacific/Apia skipped December 30, 2011. The observer keeps UTC.
    vi.stubEnv('TZ', zone);
    try {
      const p = new PrayerTimes(
        new Coordinates(55, 0, 0),
        new Date(2011, 11, 29),
        CalculationMethod.MoonsightingCommittee(),
      );
      expect(new SunnahTimes(p).middleOfTheNight.toISOString()).toBe(
        '2011-12-29T23:12:00.000Z',
      );
    } finally {
      vi.unstubAllEnvs();
    }
  },
);

test('reusing mutable inputs does not change the night for a previous day', () => {
  const date = new Date(2027, 10, 12);
  const coords = new Coordinates(1.8721, -157.4278, 14);
  const params = CalculationMethod.MuslimWorldLeague();
  params.elevationFromHorizon = { sunrise: 10, sunset: 20 };
  const p = new PrayerTimes(coords, date, params);
  const night = new SunnahTimes(p);
  expect(night.isValid).toBe(true);
  date.setDate(13);
  expect(new SunnahTimes(p)).toEqual(night);
  coords.longitude = 0;
  coords.utcOffset = 0;
  expect(new SunnahTimes(p)).toEqual(night);
  params.adjustments.fajr = 60;
  params.methodAdjustments.fajr = 30;
  params.fajrAngle = 15;
  params.elevationFromHorizon.sunrise = 400;
  params.rounding = Rounding.None;
  expect(new SunnahTimes(p)).toEqual(night);
});

test('captures subclass overrides once and keeps them for the next solar day', () => {
  class CustomParameters extends CalculationParameters {
    #portions = { fajr: 1 / 7, isha: 1 / 7 };
    #elevations = { sunrise: 250, sunset: 10 };

    override nightPortions() {
      return this.#portions;
    }

    override horizonElevations() {
      return this.#elevations;
    }
  }

  const coords = new Coordinates(60, 0, 0);
  const date = new Date(2027, 5, 21);
  const params = new CustomParameters('Other', 18, 17);
  const portions = params.nightPortions();
  const elevations = params.horizonElevations();
  const readPortions = vi.spyOn(params, 'nightPortions');
  const readElevations = vi.spyOn(params, 'horizonElevations');
  const standard = CalculationMethod.MuslimWorldLeague();
  standard.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  standard.elevationFromHorizon = { sunrise: 250, sunset: 10 };
  const expected = new PrayerTimes(coords, date, standard);
  const actual = new PrayerTimes(coords, date, params);
  expect(actual.isValid).toBe(true);
  expect(actual.sunrise).toEqual(expected.sunrise);
  expect(actual.fajr).toEqual(expected.fajr);
  expect(actual.isha).toEqual(expected.isha);
  portions.fajr = 1 / 2;
  elevations.sunrise = 0;
  expect(new SunnahTimes(actual)).toEqual(new SunnahTimes(expected));
  expect(readPortions).toHaveBeenCalledTimes(1);
  expect(readElevations).toHaveBeenCalledTimes(1);
});

test('revalidates public inputs when the original calculation context is unavailable', () => {
  const coords = new Coordinates(35, -78, -5);
  const date = new Date(2027, 0, 1);
  const p = new PrayerTimes(coords, date, CalculationMethod.NorthAmerica());
  // A proxy, like an instance from another build, has no entry in the WeakMap.
  const proxy = new Proxy(p, {});
  expect(new SunnahTimes(proxy)).toEqual(new SunnahTimes(p));
  const forDate = vi.spyOn(SolarTime, 'forDate').mockImplementation(() => {
    throw new Error('invalid inputs reached the solar calculation');
  });
  try {
    coords.latitude = Infinity;
    expect(new SunnahTimes(proxy).isValid).toBe(false);
    coords.latitude = 35;
    coords.longitude = Infinity;
    expect(new SunnahTimes(proxy).isValid).toBe(false);
    coords.longitude = -78;
    coords.utcOffset = 15;
    expect(new SunnahTimes(proxy).isValid).toBe(false);
    coords.utcOffset = -5;
    date.setTime(NaN);
    expect(new SunnahTimes(proxy).isValid).toBe(false);
    expect(new SunnahTimes(p).isValid).toBe(true);
  } finally {
    forDate.mockRestore();
  }
});

test('sunnah times honor the rounding setting of the calculation parameters', () => {
  const coords = new Coordinates(35.775, -78.6336);
  const date = new Date(2015, 6, 12);
  const nextDate = new Date(2015, 6, 13);

  // Mirrors the unrounded computation in SunnahTimes.
  const exactSunnahTimes = (p: PrayerTimes, next: PrayerTimes) => {
    const nightDuration = (next.fajr.getTime() - p.maghrib.getTime()) / 1000;
    return {
      middleOfTheNight: dateByAddingSeconds(p.maghrib, nightDuration / 2),
      lastThirdOfTheNight: dateByAddingSeconds(
        p.maghrib,
        nightDuration * (2 / 3),
      ),
    };
  };

  // With rounding disabled, the prayer times keep their seconds and the
  // sunnah times must not silently round them back to the nearest minute.
  const noneParams = CalculationMethod.NorthAmerica();
  noneParams.rounding = Rounding.None;
  const noneTimes = new PrayerTimes(coords, date, noneParams);
  const noneSunnah = new SunnahTimes(noneTimes);
  const noneExpected = exactSunnahTimes(
    noneTimes,
    new PrayerTimes(coords, nextDate, noneParams),
  );
  expect(noneSunnah.middleOfTheNight.getTime()).toBe(
    noneExpected.middleOfTheNight.getTime(),
  );
  expect(noneSunnah.lastThirdOfTheNight.getTime()).toBe(
    noneExpected.lastThirdOfTheNight.getTime(),
  );

  // With rounding up, the sunnah times are rounded up just like the prayer
  // times, rather than to the nearest minute.
  const upParams = CalculationMethod.NorthAmerica();
  upParams.rounding = Rounding.Up;
  const upTimes = new PrayerTimes(coords, date, upParams);
  const upSunnah = new SunnahTimes(upTimes);
  const upExpected = exactSunnahTimes(
    upTimes,
    new PrayerTimes(coords, nextDate, upParams),
  );
  for (const key of ['middleOfTheNight', 'lastThirdOfTheNight'] as const) {
    expect(upSunnah[key].getTime()).toBe(
      roundedMinute(upExpected[key], Rounding.Up).getTime(),
    );
  }
  // The exact last third falls 20 seconds past the minute on this date, so
  // rounding up and rounding to the nearest minute disagree.
  expect(upSunnah.lastThirdOfTheNight.getTime()).not.toBe(
    roundedMinute(upExpected.lastThirdOfTheNight, Rounding.Nearest).getTime(),
  );
});
