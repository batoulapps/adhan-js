// Calculation method and prayer time tests

import { expect, test } from 'bun:test';

import moment from 'moment-timezone';

import CalculationMethod from '../src/models/calculationMethod.js';
import CalculationParameters from '../src/models/calculationParameters.js';
import Coordinates from '../src/models/coordinates.js';
import HighLatitudeRule from '../src/models/highLatitudeRule.js';
import { Madhab } from '../src/models/madhab.js';
import * as polarCircleResolver from '../src/models/polarCircleResolution.js';
import PrayerTimes from '../src/prayerTimes.js';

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

  // @ts-expect-error -- exercise invalid input from JavaScript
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

// Verify method angles and isha intervals across calculation methods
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

// Check computed prayer times for a sample location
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

// Verify manual minute offsets shift every prayer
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
