import moment from 'moment-timezone';
import CalculationMethod from '../src/models/CalculationMethod.js';
import { dateByAddingSeconds, roundedMinute } from '../src/utils/DateUtils.js';
import Coordinates from '../src/models/Coordinates.js';
import HighLatitudeRule from '../src/models/HighLatitudeRule.js';
import { PolarCircleResolution } from '../src/models/PolarCircleResolution.js';
import PrayerTimes from '../src/PrayerTimes.js';
import { Rounding } from '../src/models/Rounding.js';
import SunnahTimes from '../src/SunnahTimes.js';
import SolarTime from '../src/astronomy/SolarTime.js';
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

test('a later Fajr adjustment affects new Sunnah times while existing times stay fixed', () => {
  const params = CalculationMethod.MuslimWorldLeague();
  const today = new PrayerTimes(
    new Coordinates(35.78, -78.64),
    new Date(2026, 0, 1),
    params,
  );
  const fajr = today.fajr.getTime();
  const original = new SunnahTimes(today);
  const midpoint = original.middleOfTheNight.getTime();

  params.adjustments.fajr = 12;
  const updated = new SunnahTimes(today);
  expect(today.fajr.getTime()).toBe(fajr);
  expect(original.middleOfTheNight.getTime()).toBe(midpoint);
  expect(updated.middleOfTheNight.getTime() - midpoint).toBe(6 * 60_000);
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

// 66°N in early June: Fajr on June 10 is at 00:23 UTC, and a Maghrib adjustment
// can bring Maghrib on June 9 (23:29 UTC) up to it or past it. Isha moves too,
// to stay five minutes after Maghrib.
test.each([
  { adjustment: 0, maghrib: '09 23:29', middle: '09 23:56', third: '10 00:05' },
  {
    adjustment: 53,
    maghrib: '10 00:22',
    middle: '10 00:23',
    third: '10 00:23',
  },
  { adjustment: 54, maghrib: '10 00:23', middle: null, third: null },
  { adjustment: 60, maghrib: '10 00:29', middle: null, third: null },
])(
  'sunnah times need a Fajr later than Maghrib (Maghrib +$adjustment min)',
  ({ adjustment, maghrib, middle, third }) => {
    const params = CalculationMethod.MuslimWorldLeague();
    params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
    params.adjustments.maghrib = adjustment;
    params.adjustments.isha = adjustment;
    const prayerTimes = new PrayerTimes(
      new Coordinates(66, 0),
      new Date(2027, 5, 9),
      params,
    );
    const utc = (date: Date) => moment(date).utc().format('DD HH:mm');
    expect(prayerTimes.isValid).toBe(true);
    expect(utc(prayerTimes.maghrib)).toBe(maghrib);
    expect(utc(prayerTimes.nextPrayerDay()!.fajr)).toBe('10 00:23');

    const sunnah = new SunnahTimes(prayerTimes);
    expect(sunnah.isValid).toBe(middle !== null);
    if (middle !== null) {
      expect(utc(sunnah.middleOfTheNight)).toBe(middle);
      expect(utc(sunnah.lastThirdOfTheNight)).toBe(third);
    }
  },
);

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
