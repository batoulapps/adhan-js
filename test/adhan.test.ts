import moment from 'moment-timezone';
import { dateByAddingSeconds, isValidDate } from '../src/utils/DateUtils.js';
import { Madhab, shadowLength } from '../src/models/Madhab.js';
import * as polarCircleResolver from '../src/models/PolarCircleResolution.js';
import { Shafaq } from '../src/models/Shafaq.js';
import { ValueOf } from '../src/utils/TypeUtils.js';
import HighLatitudeRule from '../src/models/HighLatitudeRule.js';
import CalculationMethod from '../src/models/CalculationMethod.js';
import CalculationParameters from '../src/models/CalculationParameters.js';
import Coordinates from '../src/models/Coordinates.js';
import Prayer from '../src/models/Prayer.js';
import PrayerTimes from '../src/PrayerTimes.js';
import qibla from '../src/Qibla.js';
import SunnahTimes from '../src/SunnahTimes.js';
import { Rounding } from '../src/models/Rounding.js';
import SolarTime from '../src/astronomy/SolarTime.js';
import { afterEach, describe, it, expect, test, vi } from 'vitest';

test('Verifying the night portion defined by the high latitude rule', () => {
  const p1 = new CalculationParameters('Other', 18, 18);
  expect(p1.nightPortions()).toEqual({ fajr: 0.5, isha: 0.5 });
  const north = new Coordinates(60, 0);
  expect(p1.nightPortions(north)).toEqual({ fajr: 1 / 7, isha: 1 / 7 });
  p1.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  expect(p1.nightPortions().fajr).toBe(0.5);
  expect(p1.nightPortions().isha).toBe(0.5);

  const p2 = new CalculationParameters('Other', 18, 18);
  p2.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  expect(p2.nightPortions().fajr).toBe(1 / 7);
  expect(p2.nightPortions().isha).toBe(1 / 7);

  const p3 = new CalculationParameters('Other', 10, 15);
  p3.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  expect(p3.nightPortions().fajr).toBe(10 / 60);
  expect(p3.nightPortions().isha).toBe(15 / 60);

  const p4 = new CalculationParameters('Other', 10, 15);
  // @ts-expect-error Exercise invalid input from JavaScript.
  p4.highLatitudeRule = 'invalid';

  expect(() => p4.nightPortions().fajr).toThrow(Error);
  expect(() => p4.nightPortions().isha).toThrow(/Invalid high latitude rule/);
});

test('default polarCircleResolution is AqrabBalad', () => {
  const params = new CalculationParameters('Other', 18, 18);
  expect(params.polarCircleResolution).toBe(
    polarCircleResolver.PolarCircleResolution.AqrabBalad,
  );
});

test('custom and method adjustments are independent for each instance', () => {
  const first = CalculationMethod.MuslimWorldLeague();
  const second = CalculationMethod.MuslimWorldLeague();
  first.adjustments.dhuhr = 7;
  expect(first.methodAdjustments.dhuhr).toBe(1);
  expect(second.adjustments.dhuhr).toBe(0);

  first.methodAdjustments.dhuhr = 2;
  expect(second.methodAdjustments.dhuhr).toBe(1);
});

test('Verifying the angles defined by the calculation method', () => {
  const p1 = CalculationMethod.MuslimWorldLeague();
  expect(p1.fajrAngle).toBe(18);
  expect(p1.ishaAngle).toBe(17);
  expect(p1.ishaInterval).toBe(0);
  expect(p1.method).toBe('MuslimWorldLeague');

  const p2 = CalculationMethod.Egyptian();
  expect(p2.fajrAngle).toBe(19.5);
  expect(p2.ishaAngle).toBe(17.5);
  expect(p2.ishaInterval).toBe(0);
  expect(p2.method).toBe('Egyptian');

  const p3 = CalculationMethod.Karachi();
  expect(p3.fajrAngle).toBe(18);
  expect(p3.ishaAngle).toBe(18);
  expect(p3.ishaInterval).toBe(0);
  expect(p3.method).toBe('Karachi');

  const p4 = CalculationMethod.UmmAlQura();
  expect(p4.fajrAngle).toBe(18.5);
  expect(p4.ishaAngle).toBe(0);
  expect(p4.ishaInterval).toBe(90);
  expect(p4.method).toBe('UmmAlQura');

  const p5 = CalculationMethod.Dubai();
  expect(p5.fajrAngle).toBe(18.2);
  expect(p5.ishaAngle).toBe(18.2);
  expect(p5.ishaInterval).toBe(0);
  expect(p5.method).toBe('Dubai');

  const p6 = CalculationMethod.MoonsightingCommittee();
  expect(p6.fajrAngle).toBe(18);
  expect(p6.ishaAngle).toBe(18);
  expect(p6.ishaInterval).toBe(0);
  expect(p6.method).toBe('MoonsightingCommittee');

  const p7 = CalculationMethod.NorthAmerica();
  expect(p7.fajrAngle).toBe(15);
  expect(p7.ishaAngle).toBe(15);
  expect(p7.ishaInterval).toBe(0);
  expect(p7.method).toBe('NorthAmerica');

  const p8 = CalculationMethod.Other();
  expect(p8.fajrAngle).toBe(0);
  expect(p8.ishaAngle).toBe(0);
  expect(p8.ishaInterval).toBe(0);
  expect(p8.method).toBe('Other');

  const p9 = CalculationMethod.Kuwait();
  expect(p9.fajrAngle).toBe(18);
  expect(p9.ishaAngle).toBe(17.5);
  expect(p9.ishaInterval).toBe(0);
  expect(p9.method).toBe('Kuwait');

  const p10 = CalculationMethod.Qatar();
  expect(p10.fajrAngle).toBe(18);
  expect(p10.ishaAngle).toBe(0);
  expect(p10.ishaInterval).toBe(90);
  expect(p10.method).toBe('Qatar');

  const p11 = CalculationMethod.Singapore();
  expect(p11.fajrAngle).toBe(20);
  expect(p11.ishaAngle).toBe(18);
  expect(p11.ishaInterval).toBe(0);
  expect(p11.method).toBe('Singapore');

  const p12 = CalculationMethod.Tehran();
  expect(p12.fajrAngle).toBe(17.7);
  expect(p12.ishaAngle).toBe(14);
  expect(p12.ishaInterval).toBe(0);
  expect(p12.method).toBe('Tehran');

  const p13 = CalculationMethod.Turkey();
  expect(p13.fajrAngle).toBe(18);
  expect(p13.ishaAngle).toBe(17);
  expect(p13.ishaInterval).toBe(0);
  expect(p13.method).toBe('Turkey');

  const p14 = new CalculationParameters(null, 18, 17);
  expect(p14.fajrAngle).toBe(18);
  expect(p14.ishaAngle).toBe(17);
  expect(p14.ishaInterval).toBe(0);
  expect(p14.method).toBe('Other');
});

test('calculating prayer times', () => {
  const date = new Date(2015, 6, 12);
  const params = CalculationMethod.NorthAmerica();
  params.madhab = Madhab.Hanafi;
  const p = new PrayerTimes(new Coordinates(35.775, -78.6336), date, params);

  expect(moment(p.fajr).tz('America/New_York').format('h:mm A')).toBe(
    '4:42 AM',
  );
  expect(moment(p.sunrise).tz('America/New_York').format('h:mm A')).toBe(
    '6:08 AM',
  );
  expect(moment(p.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
    '1:21 PM',
  );
  expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe('6:22 PM');
  expect(moment(p.maghrib).tz('America/New_York').format('h:mm A')).toBe(
    '8:32 PM',
  );
  expect(moment(p.isha).tz('America/New_York').format('h:mm A')).toBe(
    '9:57 PM',
  );
  expect(moment(p.isha).tz('America/New_York').format('HH:mm')).toBe('21:57');
});

test('using offsets to manually adjust prayer times', () => {
  const date = new Date(2015, 11, 1);
  const params = CalculationMethod.MuslimWorldLeague();
  params.madhab = Madhab.Shafi;
  const p = new PrayerTimes(new Coordinates(35.775, -78.6336), date, params);
  expect(moment(p.fajr).tz('America/New_York').format('h:mm A')).toBe(
    '5:35 AM',
  );
  expect(moment(p.sunrise).tz('America/New_York').format('h:mm A')).toBe(
    '7:06 AM',
  );
  expect(moment(p.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
    '12:05 PM',
  );
  expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe('2:42 PM');
  expect(moment(p.maghrib).tz('America/New_York').format('h:mm A')).toBe(
    '5:01 PM',
  );
  expect(moment(p.isha).tz('America/New_York').format('h:mm A')).toBe(
    '6:26 PM',
  );

  params.adjustments.fajr = 10;
  params.adjustments.sunrise = 10;
  params.adjustments.dhuhr = 10;
  params.adjustments.asr = 10;
  params.adjustments.maghrib = 10;
  params.adjustments.isha = 10;

  const p2 = new PrayerTimes(new Coordinates(35.775, -78.6336), date, params);
  expect(moment(p2.fajr).tz('America/New_York').format('h:mm A')).toBe(
    '5:45 AM',
  );
  expect(moment(p2.sunrise).tz('America/New_York').format('h:mm A')).toBe(
    '7:16 AM',
  );
  expect(moment(p2.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
    '12:15 PM',
  );
  expect(moment(p2.asr).tz('America/New_York').format('h:mm A')).toBe(
    '2:52 PM',
  );
  expect(moment(p2.maghrib).tz('America/New_York').format('h:mm A')).toBe(
    '5:11 PM',
  );
  expect(moment(p2.isha).tz('America/New_York').format('h:mm A')).toBe(
    '6:36 PM',
  );
});

test('calculating prayer times using the Moonsighting Committee calculation method', () => {
  // Values from http://www.moonsighting.com/pray.php
  const date = new Date(2016, 0, 31);
  const p = new PrayerTimes(
    new Coordinates(35.775, -78.6336),
    date,
    CalculationMethod.MoonsightingCommittee(),
  );
  expect(moment(p.fajr).tz('America/New_York').format('h:mm A')).toBe(
    '5:48 AM',
  );
  expect(moment(p.sunrise).tz('America/New_York').format('h:mm A')).toBe(
    '7:16 AM',
  );
  expect(moment(p.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
    '12:33 PM',
  );
  expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe('3:19 PM');
  expect(moment(p.maghrib).tz('America/New_York').format('h:mm A')).toBe(
    '5:43 PM',
  );
  expect(moment(p.isha).tz('America/New_York').format('h:mm A')).toBe(
    '7:05 PM',
  );
});

test('calculating Moonsighting Committee prayer times at a high latitude location', () => {
  // Values from http://www.moonsighting.com/pray.php
  const date = new Date(2016, 0, 1);
  const params = CalculationMethod.MoonsightingCommittee();
  params.madhab = Madhab.Hanafi;
  const p = new PrayerTimes(new Coordinates(59.9094, 10.7349), date, params);
  expect(moment(p.fajr).tz('Europe/Oslo').format('h:mm A')).toBe('7:34 AM');
  expect(moment(p.sunrise).tz('Europe/Oslo').format('h:mm A')).toBe('9:19 AM');
  expect(moment(p.dhuhr).tz('Europe/Oslo').format('h:mm A')).toBe('12:25 PM');
  expect(moment(p.asr).tz('Europe/Oslo').format('h:mm A')).toBe('1:35 PM');
  expect(moment(p.maghrib).tz('Europe/Oslo').format('h:mm A')).toBe('3:25 PM');
  expect(moment(p.isha).tz('Europe/Oslo').format('h:mm A')).toBe('5:02 PM');
});

test('applying the Moonsighting Committee 55° rule in both hemispheres', () => {
  const date = new Date(2026, 11, 1);
  const times = (latitude: number) =>
    new PrayerTimes(
      new Coordinates(latitude, 0),
      date,
      CalculationMethod.MoonsightingCommittee(),
    );

  const south = times(-58);
  expect(moment(south.fajr).tz('UTC').format('HH:mm')).toBe('02:06');
  expect(moment(south.isha).tz('UTC').format('HH:mm')).toBe('21:33');

  // Exactly 55° uses a seventh of the night, the same as just beyond it
  for (const sign of [1, -1]) {
    const night = (latitude: number) => {
      const p = times(sign * latitude);
      return p.sunrise.getTime() - p.fajr.getTime();
    };
    expect(Math.abs(night(55) - night(55.001))).toBeLessThanOrEqual(60_000);
  }
});

test('calculating times for turkey method', () => {
  // values from https://namazvakitleri.diyanet.gov.tr/en-US/9541/prayer-time-for-istanbul
  const date = new Date(2020, 3, 16);
  const params = CalculationMethod.Turkey();
  const p = new PrayerTimes(new Coordinates(41.005616, 28.97638), date, params);
  expect(moment(p.fajr).tz('Europe/Istanbul').format('h:mm A')).toBe('4:44 AM');
  expect(moment(p.sunrise).tz('Europe/Istanbul').format('h:mm A')).toBe(
    '6:16 AM',
  );
  expect(moment(p.dhuhr).tz('Europe/Istanbul').format('h:mm A')).toBe(
    '1:09 PM',
  );
  expect(moment(p.asr).tz('Europe/Istanbul').format('h:mm A')).toBe('4:52 PM');
  expect(moment(p.maghrib).tz('Europe/Istanbul').format('h:mm A')).toBe(
    '7:52 PM',
  );
  expect(moment(p.isha).tz('Europe/Istanbul').format('h:mm A')).toBe('9:19 PM'); // original time 9:18 PM
});

test('calculating times for the egyptian method', () => {
  const date = new Date(2020, 0, 1);
  const params = CalculationMethod.Egyptian();
  const p = new PrayerTimes(
    new Coordinates(30.028703, 31.249528),
    date,
    params,
  );
  expect(moment(p.fajr).tz('Africa/Cairo').format('h:mm A')).toBe('5:18 AM');
  expect(moment(p.sunrise).tz('Africa/Cairo').format('h:mm A')).toBe('6:51 AM');
  expect(moment(p.dhuhr).tz('Africa/Cairo').format('h:mm A')).toBe('11:59 AM');
  expect(moment(p.asr).tz('Africa/Cairo').format('h:mm A')).toBe('2:47 PM');
  expect(moment(p.maghrib).tz('Africa/Cairo').format('h:mm A')).toBe('5:06 PM');
  expect(moment(p.isha).tz('Africa/Cairo').format('h:mm A')).toBe('6:29 PM');
});

test('Singapore, Malaysia and Indonesia calculation methods', () => {
  const none = { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };

  expect(CalculationMethod.Singapore()).toMatchObject({
    method: 'Singapore',
    fajrAngle: 20,
    ishaAngle: 18,
    ishaInterval: 0,
    rounding: Rounding.Up,
    methodAdjustments: { ...none, dhuhr: 1 },
  });

  const malaysia = {
    method: 'Malaysia',
    fajrAngle: 18,
    ishaAngle: 18,
    ishaInterval: 0,
    rounding: Rounding.Up,
    methodAdjustments: { ...none, sunrise: -1, dhuhr: 1 },
  };
  expect(CalculationMethod.Malaysia()).toMatchObject(malaysia);
  expect(CalculationMethod.Malaysia().maghribAngle).toBeFalsy();

  expect(CalculationMethod.MalaysiaKelantan()).toMatchObject({
    ...malaysia,
    method: 'MalaysiaKelantan',
    ishaAngle: 17,
  });
  expect(CalculationMethod.MalaysiaKelantan().maghribAngle).toBeFalsy();

  expect(CalculationMethod.Indonesia()).toMatchObject({
    method: 'Indonesia',
    fajrAngle: 20,
    maghribAngle: 1,
    ishaAngle: 18,
    ishaInterval: 0,
    rounding: Rounding.Up,
    methodAdjustments: {
      fajr: 2,
      sunrise: -4,
      dhuhr: 3,
      asr: 2,
      maghrib: 2,
      isha: 2,
    },
  });
});

test('calculating times for the singapore method', () => {
  const date = new Date(2021, 5, 14);
  const params = CalculationMethod.Singapore();
  const p = new PrayerTimes(
    new Coordinates(3.7333333333, 101.3833333333),
    date,
    params,
  );
  expect(moment(p.fajr).tz('Asia/Kuala_Lumpur').format('h:mm A')).toBe(
    '5:41 AM',
  );
  expect(moment(p.sunrise).tz('Asia/Kuala_Lumpur').format('h:mm A')).toBe(
    '7:05 AM',
  );
  expect(moment(p.dhuhr).tz('Asia/Kuala_Lumpur').format('h:mm A')).toBe(
    '1:16 PM',
  );
  expect(moment(p.asr).tz('Asia/Kuala_Lumpur').format('h:mm A')).toBe(
    '4:42 PM',
  );
  expect(moment(p.maghrib).tz('Asia/Kuala_Lumpur').format('h:mm A')).toBe(
    '7:25 PM',
  );
  expect(moment(p.isha).tz('Asia/Kuala_Lumpur').format('h:mm A')).toBe(
    '8:41 PM',
  );
});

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
  // A synthetic horizon dip makes 48° the first usable latitude.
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

describe('Moonsighting Committee method with shafaq general', () => {
  // Values from http://www.moonsighting.com/pray.php
  test('Shafaq general in winter', () => {
    const date = new Date(2021, 0, 1);
    const params = CalculationMethod.MoonsightingCommittee();
    params.shafaq = Shafaq.General;
    params.madhab = Madhab.Hanafi;
    const p = new PrayerTimes(new Coordinates(43.494, -79.844), date, params);
    expect(moment(p.fajr).tz('America/New_York').format('h:mm A')).toBe(
      '6:16 AM',
    );
    expect(moment(p.sunrise).tz('America/New_York').format('h:mm A')).toBe(
      '7:52 AM',
    );
    expect(moment(p.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
      '12:28 PM',
    );
    expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe(
      '3:12 PM',
    );
    expect(moment(p.maghrib).tz('America/New_York').format('h:mm A')).toBe(
      '4:57 PM',
    );
    expect(moment(p.isha).tz('America/New_York').format('h:mm A')).toBe(
      '6:27 PM',
    );
  });

  test('Shafaq general in Spring', () => {
    const date = new Date(2021, 3, 1);
    const params = CalculationMethod.MoonsightingCommittee();
    params.shafaq = Shafaq.General;
    params.madhab = Madhab.Hanafi;
    const p = new PrayerTimes(new Coordinates(43.494, -79.844), date, params);
    expect(moment(p.fajr).tz('America/New_York').format('h:mm A')).toBe(
      '5:28 AM',
    );
    expect(moment(p.sunrise).tz('America/New_York').format('h:mm A')).toBe(
      '7:01 AM',
    );
    expect(moment(p.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
      '1:28 PM',
    );
    expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe(
      '5:53 PM',
    );
    expect(moment(p.maghrib).tz('America/New_York').format('h:mm A')).toBe(
      '7:49 PM',
    );
    expect(moment(p.isha).tz('America/New_York').format('h:mm A')).toBe(
      '9:01 PM',
    );
  });

  test('Shafaq general in Summer', () => {
    const date = new Date(2021, 6, 1);
    const params = CalculationMethod.MoonsightingCommittee();
    params.shafaq = Shafaq.General;
    params.madhab = Madhab.Hanafi;
    const p = new PrayerTimes(new Coordinates(43.494, -79.844), date, params);
    expect(moment(p.fajr).tz('America/New_York').format('h:mm A')).toBe(
      '3:52 AM',
    );
    expect(moment(p.sunrise).tz('America/New_York').format('h:mm A')).toBe(
      '5:42 AM',
    );
    expect(moment(p.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
      '1:28 PM',
    );
    expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe(
      '6:42 PM',
    );
    expect(moment(p.maghrib).tz('America/New_York').format('h:mm A')).toBe(
      '9:07 PM',
    );
    expect(moment(p.isha).tz('America/New_York').format('h:mm A')).toBe(
      '10:22 PM',
    );
  });

  test('Shafaq general in Fall', () => {
    const date = new Date(2021, 10, 1);
    const params = CalculationMethod.MoonsightingCommittee();
    params.shafaq = Shafaq.General;
    params.madhab = Madhab.Hanafi;
    const p = new PrayerTimes(new Coordinates(43.494, -79.844), date, params);
    expect(moment(p.fajr).tz('America/New_York').format('h:mm A')).toBe(
      '6:22 AM',
    );
    expect(moment(p.sunrise).tz('America/New_York').format('h:mm A')).toBe(
      '7:55 AM',
    );
    expect(moment(p.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
      '1:08 PM',
    );
    expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe(
      '4:27 PM',
    );
    expect(moment(p.maghrib).tz('America/New_York').format('h:mm A')).toBe(
      '6:13 PM',
    );
    expect(moment(p.isha).tz('America/New_York').format('h:mm A')).toBe(
      '7:35 PM',
    );
  });
});

describe('Moonsighting Committee method with shafaq ahmer', () => {
  // Values from http://www.moonsighting.com/pray.php
  test('Shafaq ahmer in winter', () => {
    const date = new Date(2021, 0, 1);
    const params = CalculationMethod.MoonsightingCommittee();
    params.shafaq = Shafaq.Ahmer;
    const p = new PrayerTimes(new Coordinates(43.494, -79.844), date, params);
    expect(moment(p.fajr).tz('America/New_York').format('h:mm A')).toBe(
      '6:16 AM',
    );
    expect(moment(p.sunrise).tz('America/New_York').format('h:mm A')).toBe(
      '7:52 AM',
    );
    expect(moment(p.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
      '12:28 PM',
    );
    expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe(
      '2:36 PM',
    );
    expect(moment(p.maghrib).tz('America/New_York').format('h:mm A')).toBe(
      '4:57 PM',
    );
    expect(moment(p.isha).tz('America/New_York').format('h:mm A')).toBe(
      '6:07 PM',
    ); // value from source is 6:08 PM
  });

  test('Shafaq ahmer in Spring', () => {
    const date = new Date(2021, 3, 1);
    const params = CalculationMethod.MoonsightingCommittee();
    params.shafaq = Shafaq.Ahmer;
    const p = new PrayerTimes(new Coordinates(43.494, -79.844), date, params);
    expect(moment(p.fajr).tz('America/New_York').format('h:mm A')).toBe(
      '5:28 AM',
    );
    expect(moment(p.sunrise).tz('America/New_York').format('h:mm A')).toBe(
      '7:01 AM',
    );
    expect(moment(p.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
      '1:28 PM',
    );
    expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe(
      '4:58 PM',
    );
    expect(moment(p.maghrib).tz('America/New_York').format('h:mm A')).toBe(
      '7:49 PM',
    );
    expect(moment(p.isha).tz('America/New_York').format('h:mm A')).toBe(
      '8:45 PM',
    );
  });

  test('Shafaq ahmer in Summer', () => {
    const date = new Date(2021, 6, 1);
    const params = CalculationMethod.MoonsightingCommittee();
    params.shafaq = Shafaq.Ahmer;
    const p = new PrayerTimes(new Coordinates(43.494, -79.844), date, params);
    expect(moment(p.fajr).tz('America/New_York').format('h:mm A')).toBe(
      '3:52 AM',
    );
    expect(moment(p.sunrise).tz('America/New_York').format('h:mm A')).toBe(
      '5:42 AM',
    );
    expect(moment(p.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
      '1:28 PM',
    );
    expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe(
      '5:29 PM',
    );
    expect(moment(p.maghrib).tz('America/New_York').format('h:mm A')).toBe(
      '9:07 PM',
    );
    expect(moment(p.isha).tz('America/New_York').format('h:mm A')).toBe(
      '10:19 PM',
    );
  });

  test('Shafaq ahmer in Fall', () => {
    const date = new Date(2021, 10, 1);
    const params = CalculationMethod.MoonsightingCommittee();
    params.shafaq = Shafaq.Ahmer;
    const p = new PrayerTimes(new Coordinates(43.494, -79.844), date, params);
    expect(moment(p.fajr).tz('America/New_York').format('h:mm A')).toBe(
      '6:22 AM',
    );
    expect(moment(p.sunrise).tz('America/New_York').format('h:mm A')).toBe(
      '7:55 AM',
    );
    expect(moment(p.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
      '1:08 PM',
    );
    expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe(
      '3:46 PM',
    );
    expect(moment(p.maghrib).tz('America/New_York').format('h:mm A')).toBe(
      '6:13 PM',
    );
    expect(moment(p.isha).tz('America/New_York').format('h:mm A')).toBe(
      '7:15 PM',
    );
  });
});

describe('Moonsighting Committee method with shafaq abyad', () => {
  // Values from http://www.moonsighting.com/pray.php
  test('Shafaq abyad in winter', () => {
    const date = new Date(2021, 0, 1);
    const params = CalculationMethod.MoonsightingCommittee();
    params.shafaq = Shafaq.Abyad;
    params.madhab = Madhab.Hanafi;
    const p = new PrayerTimes(new Coordinates(43.494, -79.844), date, params);
    expect(moment(p.fajr).tz('America/New_York').format('h:mm A')).toBe(
      '6:16 AM',
    );
    expect(moment(p.sunrise).tz('America/New_York').format('h:mm A')).toBe(
      '7:52 AM',
    );
    expect(moment(p.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
      '12:28 PM',
    );
    expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe(
      '3:12 PM',
    );
    expect(moment(p.maghrib).tz('America/New_York').format('h:mm A')).toBe(
      '4:57 PM',
    );
    expect(moment(p.isha).tz('America/New_York').format('h:mm A')).toBe(
      '6:28 PM',
    );
  });

  test('Shafaq abyad in Spring', () => {
    const date = new Date(2021, 3, 1);
    const params = CalculationMethod.MoonsightingCommittee();
    params.shafaq = Shafaq.Abyad;
    params.madhab = Madhab.Hanafi;
    const p = new PrayerTimes(new Coordinates(43.494, -79.844), date, params);
    expect(moment(p.fajr).tz('America/New_York').format('h:mm A')).toBe(
      '5:28 AM',
    );
    expect(moment(p.sunrise).tz('America/New_York').format('h:mm A')).toBe(
      '7:01 AM',
    );
    expect(moment(p.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
      '1:28 PM',
    );
    expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe(
      '5:53 PM',
    );
    expect(moment(p.maghrib).tz('America/New_York').format('h:mm A')).toBe(
      '7:49 PM',
    );
    expect(moment(p.isha).tz('America/New_York').format('h:mm A')).toBe(
      '9:12 PM',
    );
  });

  test('Shafaq abyad in Summer', () => {
    const date = new Date(2021, 6, 1);
    const params = CalculationMethod.MoonsightingCommittee();
    params.shafaq = Shafaq.Abyad;
    params.madhab = Madhab.Hanafi;
    const p = new PrayerTimes(new Coordinates(43.494, -79.844), date, params);
    expect(moment(p.fajr).tz('America/New_York').format('h:mm A')).toBe(
      '3:52 AM',
    );
    expect(moment(p.sunrise).tz('America/New_York').format('h:mm A')).toBe(
      '5:42 AM',
    );
    expect(moment(p.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
      '1:28 PM',
    );
    expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe(
      '6:42 PM',
    );
    expect(moment(p.maghrib).tz('America/New_York').format('h:mm A')).toBe(
      '9:07 PM',
    );
    expect(moment(p.isha).tz('America/New_York').format('h:mm A')).toBe(
      '11:17 PM',
    );
  });

  test('Shafaq abyad in Fall', () => {
    const date = new Date(2021, 10, 1);
    const params = CalculationMethod.MoonsightingCommittee();
    params.shafaq = Shafaq.Abyad;
    params.madhab = Madhab.Hanafi;
    const p = new PrayerTimes(new Coordinates(43.494, -79.844), date, params);
    expect(moment(p.fajr).tz('America/New_York').format('h:mm A')).toBe(
      '6:22 AM',
    );
    expect(moment(p.sunrise).tz('America/New_York').format('h:mm A')).toBe(
      '7:55 AM',
    );
    expect(moment(p.dhuhr).tz('America/New_York').format('h:mm A')).toBe(
      '1:08 PM',
    );
    expect(moment(p.asr).tz('America/New_York').format('h:mm A')).toBe(
      '4:27 PM',
    );
    expect(moment(p.maghrib).tz('America/New_York').format('h:mm A')).toBe(
      '6:13 PM',
    );
    expect(moment(p.isha).tz('America/New_York').format('h:mm A')).toBe(
      '7:37 PM',
    );
  });
});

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

  // AqrabYaum borrows another day's solar geometry, but must always relabel
  // the result onto the originally requested calendar date - otherwise
  // currentPrayer()/nextPrayer() would compare "now" against the wrong day
  // entirely. This checks the calendar date directly rather than relying on
  // ordering (fajr < sunrise < ... < isha), since ordering alone doesn't
  // guarantee which day the times landed on. Dhuhr (solar noon) is used here
  // since it's the field least likely to sit near a UTC day boundary.
  const expectDhuhrOnRequestedDate = (
    prayersTimes: PrayerTimes,
    date: Date,
  ) => {
    expect(prayersTimes.dhuhr.getUTCFullYear()).toBe(date.getFullYear());
    expect(prayersTimes.dhuhr.getUTCMonth()).toBe(date.getMonth());
    expect(prayersTimes.dhuhr.getUTCDate()).toBe(date.getDate());
  };

  describe('Regular computation', () => {
    afterEach(() => vi.restoreAllMocks());

    it('does not search for a different date or latitude when unresolved', () => {
      const byDate = vi.spyOn(SolarTime.prototype, 'addingDays');
      const byLatitude = vi.spyOn(SolarTime.prototype, 'atLatitude');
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
        const resolve = vi.spyOn(polarCircleResolver, 'resolvePolarCircle');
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

      // The Sun neither rises nor sets here from June 3 to July 8, 2020
      // (confirmed with JPL DE440), so times come from the closest day outside
      // that period.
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
  // On this night the Sun does not reach 15° below the horizon (confirmed with
  // JPL DE440), so Isha is the seventh of the night time. Previously a
  // spurious 15° time 32 minutes earlier was used instead.
  const coordinates = new Coordinates(61.2181, -149.9003);
  const params = CalculationMethod.NorthAmerica();
  params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  const p = new PrayerTimes(coordinates, new Date(2025, 3, 26), params);
  expect(p.isha.toISOString()).toBe('2025-04-27T07:02:00.000Z');
});

test('asr uses the solar declination at transit', () => {
  // Reference times are when the Sun's geometric altitude satisfies
  // cot(a) = shadowLength + tan(|latitude - declination at transit|),
  // computed with JPL DE440 (Skyfield). In Toronto transit is ~17.5h after
  // 0h UT, so using the declination at 0h UT shifted Asr by up to ~65s.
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
  // A misconfigured ishaInterval (below the 5 minute minimum gap) makes
  // maghrib and isha collide at any latitude or date, so neither AqrabYaum
  // nor AqrabBalad can ever find a valid substitute.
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
  // Coordinates near the International Date Line (longitude ~177.24°E).
  // Prior to the approximateTransit fix, the solar transit would be miscalculated
  // as just before UTC midnight instead of just after, causing prayer times to be
  // off by a full day. Verify that all prayer times are in the correct order.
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
    const date = new Date(2027, 10, 12);
    for (const offset of [undefined, 12]) {
      const wrapped = new Coordinates(0, input, offset);
      const canonical = new Coordinates(0, normalized, offset);
      expect(wrapped.longitude).toBe(normalized);
      expect(qibla(wrapped)).toBe(qibla(canonical));
      const actual = new PrayerTimes(wrapped, date, params);
      const expected = new PrayerTimes(canonical, date, params);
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
      // For AqrabYaum the next day uses a future substitute, unlike today.
      expect(format(new SunnahTimes(p).lastThirdOfTheNight, 'Etc/GMT-12')).toBe(
        lastThird,
      );
    },
  );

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
    // Solar noon is about 12 hours from local noon, so the transit nearest
    // local noon could be on either side of it. The next day should still be
    // the next transit.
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
    // Transits at September 13, 05:59:59 UTC and September 14, 05:59:38 UTC
    // are both about 12 hours from local noon. The second is 23 seconds closer.
    const params = CalculationMethod.UmmAlQura();
    params.rounding = Rounding.None;
    const p = new PrayerTimes(
      new Coordinates(0, 89.025, -6),
      new Date(2027, 8, 13),
      params,
    );
    expect(p.dhuhr.toISOString()).toBe('2027-09-14T05:59:38.000Z');
  });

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
