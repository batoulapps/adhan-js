// Prayer query, madhab, and high latitude rule tests

import { expect, test } from 'bun:test';

import moment from 'moment-timezone';

import CalculationMethod from '../src/models/calculationMethod.js';
import Coordinates from '../src/models/coordinates.js';
import HighLatitudeRule from '../src/models/highLatitudeRule.js';
import { Madhab, shadowLength } from '../src/models/madhab.js';
import Prayer from '../src/models/prayer.js';
import PrayerTimes from '../src/prayerTimes.js';
import SunnahTimes from '../src/sunnahTimes.js';
import { dateByAddingSeconds } from '../src/utils/dateUtils.js';
import type { ValueOf } from '../src/utils/typeUtils.js';

// Verify prayer lookup by name across all prayer slots
test('getting the time for a given prayer', () => {
  const date = new Date(2016, 6, 1);
  const params = CalculationMethod.MuslimWorldLeague();
  params.madhab = Madhab.Hanafi;
  params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  const p = new PrayerTimes(new Coordinates(59.9094, 10.7349), date, params);
  expect(p.timeForPrayer(Prayer.Fajr)).toBe(p.fajr);
  expect(p.timeForPrayer(Prayer.Sunrise)).toBe(p.sunrise);
  expect(p.timeForPrayer(Prayer.Dhuhr)).toBe(p.dhuhr);
  expect(p.timeForPrayer(Prayer.Asr)).toBe(p.asr);
  expect(p.timeForPrayer(Prayer.Maghrib)).toBe(p.maghrib);
  expect(p.timeForPrayer(Prayer.Isha)).toBe(p.isha);
  expect(p.timeForPrayer(Prayer.None)).toBeNull();
});

test('getting the current prayer', () => {
  const date = new Date(2015, 8, 1);
  const params = CalculationMethod.Karachi();
  params.madhab = Madhab.Hanafi;
  params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  const p = new PrayerTimes(
    new Coordinates(33.720817, 73.090032),
    date,
    params,
  );
  expect(p.currentPrayer(dateByAddingSeconds(p.fajr, -1))).toBe(Prayer.None);
  expect(p.currentPrayer(p.fajr)).toBe(Prayer.Fajr);
  expect(p.currentPrayer(dateByAddingSeconds(p.fajr, 1))).toBe(Prayer.Fajr);
  expect(p.currentPrayer(dateByAddingSeconds(p.sunrise, 1))).toBe(
    Prayer.Sunrise,
  );
  expect(p.currentPrayer(dateByAddingSeconds(p.dhuhr, 1))).toBe(Prayer.Dhuhr);
  expect(p.currentPrayer(dateByAddingSeconds(p.asr, 1))).toBe(Prayer.Asr);
  expect(p.currentPrayer(dateByAddingSeconds(p.maghrib, 1))).toBe(
    Prayer.Maghrib,
  );
  expect(p.currentPrayer(dateByAddingSeconds(p.isha, 1))).toBe(Prayer.Isha);
});

test('changing the time for asr with different madhabs', () => {
  const date = new Date(2015, 11, 1);
  const params = CalculationMethod.MuslimWorldLeague();
  params.madhab = Madhab.Shafi;
  const p = new PrayerTimes(new Coordinates(35.775, -78.6336), date, params);
  expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe('2:42 PM');

  params.madhab = Madhab.Hanafi;

  const p2 = new PrayerTimes(new Coordinates(35.775, -78.6336), date, params);
  expect(moment(p2.asr).tz('America/New_York').format('h:mm A')).toBe(
    '3:22 PM',
  );
});

// Verify next-prayer transitions and the live default query
test('getting the next prayer', () => {
  const date = new Date(2015, 8, 1);
  const params = CalculationMethod.Karachi();
  params.madhab = Madhab.Hanafi;
  params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  const p = new PrayerTimes(
    new Coordinates(33.720817, 73.090032),
    date,
    params,
  );
  expect(p.nextPrayer(dateByAddingSeconds(p.fajr, -1))).toBe(Prayer.Fajr);
  expect(p.nextPrayer(p.fajr)).toBe(Prayer.Sunrise);
  expect(p.nextPrayer(dateByAddingSeconds(p.fajr, 1))).toBe(Prayer.Sunrise);
  expect(p.nextPrayer(dateByAddingSeconds(p.sunrise, 1))).toBe(Prayer.Dhuhr);
  expect(p.nextPrayer(dateByAddingSeconds(p.dhuhr, 1))).toBe(Prayer.Asr);
  expect(p.nextPrayer(dateByAddingSeconds(p.asr, 1))).toBe(Prayer.Maghrib);
  expect(p.nextPrayer(dateByAddingSeconds(p.maghrib, 1))).toBe(Prayer.Isha);
  expect(p.nextPrayer(dateByAddingSeconds(p.isha, 1))).toBe(Prayer.None);
});

test('getting the current next prayer', () => {
  const date = new Date();
  const params = CalculationMethod.Karachi();
  params.madhab = Madhab.Hanafi;
  params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  const p = new PrayerTimes(
    new Coordinates(33.720817, 73.090032),
    date,
    params,
  );
  const current = p.currentPrayer();
  const next = p.nextPrayer();
  expect(current !== 'none' || next !== 'none').toBeTruthy();
});

test('getting the madhab shadow length', () => {
  expect(shadowLength(Madhab.Shafi)).toBe(1);
  expect(shadowLength(Madhab.Hanafi)).toBe(2);
  const invalidMadhab = () =>
    shadowLength((Madhab as unknown as { Foo: ValueOf<typeof Madhab> }).Foo);
  expect(invalidMadhab).toThrow(Error);
  expect(invalidMadhab).toThrow('Invalid Madhab');
});

// Check high latitude defaults and explicit rule overrides
test('uses the recommended rule at 60°N unless explicitly overridden', () => {
  const date = new Date(2027, 5, 21);
  const coords = new Coordinates(60, 0, 0);
  const params = CalculationMethod.MuslimWorldLeague();
  const times = new PrayerTimes(coords, date, params);
  expect(times.fajr.toISOString()).toBe('2027-06-21T01:52:00.000Z');
  expect(times.sunrise.toISOString()).toBe('2027-06-21T02:36:00.000Z');
  expect(times.maghrib.toISOString()).toBe('2027-06-21T21:28:00.000Z');
  expect(times.isha.toISOString()).toBe('2027-06-21T22:12:00.000Z');
  expect(new SunnahTimes(times).lastThirdOfTheNight.toISOString()).toBe(
    '2027-06-22T00:24:00.000Z',
  );

  params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  const legacy = new PrayerTimes(coords, date, params);
  expect(legacy.fajr.toISOString()).toBe('2027-06-21T00:02:00.000Z');
  expect(legacy.isha.toISOString()).toBe('2027-06-22T00:02:00.000Z');
});

test.each([
  [48, 5, '00:42', '22:55', '02:52', '21:11'],
  [-48, 11, '00:38', '22:51', '02:48', '21:08'],
] as const)(
  'selects the rule at and just beyond %s° when reusing parameters',
  (latitude, month, middleFajr, middleIsha, seventhFajr, seventhIsha) => {
    const date = new Date(2027, month, 21);
    const params = CalculationMethod.MuslimWorldLeague();
    const boundary = new Coordinates(latitude, 0, 0);
    const beyond = new Coordinates(Math.sign(latitude) * 48.001, 0, 0);
    const twilight = (coords: Coordinates) => {
      const times = new PrayerTimes(coords, date, params);
      return [times.fajr, times.isha].map((time) =>
        time.toISOString().slice(11, 16),
      );
    };
    expect(twilight(boundary)).toEqual([middleFajr, middleIsha]);
    expect(twilight(beyond)).toEqual([seventhFajr, seventhIsha]);
    expect(params.highLatitudeRule).toBeUndefined();

    params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
    expect(twilight(beyond)).toEqual([middleFajr, middleIsha]);
    params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
    expect(twilight(boundary)).toEqual([seventhFajr, seventhIsha]);
  },
);

test('AqrabBalad uses the substitute latitude for the default rule', () => {
  const params = CalculationMethod.MuslimWorldLeague();

  // A synthetic horizon dip makes 48° the first usable latitude
  params.elevationFromHorizon = 245000;
  const date = new Date(2027, 5, 21);
  const coords = new Coordinates(70, 0, 0);
  const times = new PrayerTimes(coords, date, params);
  expect(times.sunrise.toISOString()).toBe('2027-06-21T00:28:00.000Z');
  expect(times.fajr.toISOString()).toBe('2027-06-21T00:02:00.000Z');
  expect(times.isha.toISOString()).toBe('2027-06-22T00:02:00.000Z');

  params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  const explicit = new PrayerTimes(coords, date, params);
  expect(explicit.fajr.toISOString()).toBe('2027-06-21T00:20:00.000Z');
  expect(explicit.isha.toISOString()).toBe('2027-06-21T23:43:00.000Z');
});

test('adjusting prayer time with high latitude rule', () => {
  const date = new Date(2020, 5, 15);
  const params = CalculationMethod.MuslimWorldLeague();
  const tzid = 'Europe/London';
  const coords = new Coordinates(55.983226, -3.216649);

  params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  const p1 = new PrayerTimes(coords, date, params);
  expect(moment(p1.fajr).tz(tzid).format('h:mm A')).toBe('1:14 AM');
  expect(moment(p1.sunrise).tz(tzid).format('h:mm A')).toBe('4:26 AM');
  expect(moment(p1.dhuhr).tz(tzid).format('h:mm A')).toBe('1:14 PM');
  expect(moment(p1.asr).tz(tzid).format('h:mm A')).toBe('5:46 PM');
  expect(moment(p1.maghrib).tz(tzid).format('h:mm A')).toBe('10:01 PM');
  expect(moment(p1.isha).tz(tzid).format('h:mm A')).toBe('1:14 AM');

  params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  const p2 = new PrayerTimes(coords, date, params);
  expect(moment(p2.fajr).tz(tzid).format('h:mm A')).toBe('3:31 AM');
  expect(moment(p2.sunrise).tz(tzid).format('h:mm A')).toBe('4:26 AM');
  expect(moment(p2.dhuhr).tz(tzid).format('h:mm A')).toBe('1:14 PM');
  expect(moment(p2.asr).tz(tzid).format('h:mm A')).toBe('5:46 PM');
  expect(moment(p2.maghrib).tz(tzid).format('h:mm A')).toBe('10:01 PM');
  expect(moment(p2.isha).tz(tzid).format('h:mm A')).toBe('10:56 PM');

  params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  const p3 = new PrayerTimes(coords, date, params);
  expect(moment(p3.fajr).tz(tzid).format('h:mm A')).toBe('2:31 AM');
  expect(moment(p3.sunrise).tz(tzid).format('h:mm A')).toBe('4:26 AM');
  expect(moment(p3.dhuhr).tz(tzid).format('h:mm A')).toBe('1:14 PM');
  expect(moment(p3.asr).tz(tzid).format('h:mm A')).toBe('5:46 PM');
  expect(moment(p3.maghrib).tz(tzid).format('h:mm A')).toBe('10:01 PM');
  expect(moment(p3.isha).tz(tzid).format('h:mm A')).toBe('11:50 PM');
});

// Verify recommended high latitude rule across both hemispheres
test('getting recommended high latitude rule', () => {
  const coords1 = new Coordinates(45.983226, -3.216649);
  expect(HighLatitudeRule.recommended(coords1)).toBe(
    HighLatitudeRule.MiddleOfTheNight,
  );

  const coords2 = new Coordinates(48.983226, -3.216649);
  expect(HighLatitudeRule.recommended(coords2)).toBe(
    HighLatitudeRule.SeventhOfTheNight,
  );

  const coords3 = new Coordinates(-48.983226, -3.216649);
  expect(HighLatitudeRule.recommended(coords3)).toBe(
    HighLatitudeRule.SeventhOfTheNight,
  );

  const coords4 = new Coordinates(-45.983226, -3.216649);
  expect(HighLatitudeRule.recommended(coords4)).toBe(
    HighLatitudeRule.MiddleOfTheNight,
  );
});
