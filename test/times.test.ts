// Compare calculated prayer times against upstream shared fixtures

import { expect, test } from 'bun:test';
import fs from 'fs';

import moment from 'moment-timezone';

import CalculationMethod from '../src/models/calculationMethod.js';
import type CalculationParameters from '../src/models/calculationParameters.js';
import Coordinates from '../src/models/coordinates.js';
import HighLatitudeRule from '../src/models/highLatitudeRule.js';
import { Madhab } from '../src/models/madhab.js';
import PrayerTimes from '../src/prayerTimes.js';

// Map fixture parameters to calculation parameters
function parseParams(data: {
  method: string;
  madhab: string;
  highLatitudeRule: string;
}) {
  let params: CalculationParameters;

  const method = data.method;
  if (method === 'MuslimWorldLeague') {
    params = CalculationMethod.MuslimWorldLeague();
  } else if (method === 'Egyptian') {
    params = CalculationMethod.Egyptian();
  } else if (method === 'Karachi') {
    params = CalculationMethod.Karachi();
  } else if (method === 'UmmAlQura') {
    params = CalculationMethod.UmmAlQura();
  } else if (method === 'Dubai') {
    params = CalculationMethod.Dubai();
  } else if (method === 'MoonsightingCommittee') {
    params = CalculationMethod.MoonsightingCommittee();
  } else if (method === 'NorthAmerica') {
    params = CalculationMethod.NorthAmerica();
  } else if (method === 'Kuwait') {
    params = CalculationMethod.Kuwait();
  } else if (method === 'Qatar') {
    params = CalculationMethod.Qatar();
  } else if (method === 'Singapore') {
    params = CalculationMethod.Singapore();
  } else if (method === 'Turkey') {
    params = CalculationMethod.Turkey();
  } else if (method === 'Tehran') {
    params = CalculationMethod.Tehran();
  } else {
    params = CalculationMethod.Other();
  }

  const madhab = data.madhab;
  if (madhab === 'Shafi') {
    params.madhab = Madhab.Shafi;
  } else if (madhab === 'Hanafi') {
    params.madhab = Madhab.Hanafi;
  }

  const highLatRule = data.highLatitudeRule;
  if (highLatRule === 'SeventhOfTheNight') {
    params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  } else if (highLatRule === 'TwilightAngle') {
    params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  } else {
    params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  }

  return params;
}

// Compare calculated times against fixture expectations within tolerance
function expectWithinRange(
  actual: Date,
  comparison: Date,
  variance: number,
): void {
  const deltaMs = Math.abs(actual.getTime() - comparison.getTime());
  expect(deltaMs).toBeLessThanOrEqual(variance * 60_000);
}

interface TestFileTime {
  date: string;
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}

interface TestFile {
  params: {
    latitude: number;
    longitude: number;
    timezone: string;
    method: string;
    madhab: string;
    highLatitudeRule: string;
  };
  source: string[];
  variance: number;
  times: TestFileTime[];
}

// Validate every upstream fixture against calculated prayer times
fs.readdirSync('Shared/Times').forEach(function (filename) {
  test(`compare calculated times against the prayer times in ${filename}`, () => {
    const file_contents = fs.readFileSync('Shared/Times/' + filename);
    const data = JSON.parse(file_contents.toString()) as TestFile;
    const coordinates = new Coordinates(
      data.params.latitude,
      data.params.longitude,
    );
    const params = parseParams(data.params);
    const variance = data.variance || 0;
    data.times.forEach(function (time) {
      const date = moment(time.date, 'YYYY-MM-DD').toDate();
      const p = new PrayerTimes(coordinates, date, params);

      const testFajr = moment
        .tz(
          time.date + ' ' + time.fajr,
          'YYYY-MM-DD h:mm A',
          data.params.timezone,
        )
        .toDate();
      const testSunrise = moment
        .tz(
          time.date + ' ' + time.sunrise,
          'YYYY-MM-DD h:mm A',
          data.params.timezone,
        )
        .toDate();
      const testDhuhr = moment
        .tz(
          time.date + ' ' + time.dhuhr,
          'YYYY-MM-DD h:mm A',
          data.params.timezone,
        )
        .toDate();
      const testAsr = moment
        .tz(
          time.date + ' ' + time.asr,
          'YYYY-MM-DD h:mm A',
          data.params.timezone,
        )
        .toDate();
      const testMaghrib = moment
        .tz(
          time.date + ' ' + time.maghrib,
          'YYYY-MM-DD h:mm A',
          data.params.timezone,
        )
        .toDate();
      const testIsha = moment
        .tz(
          time.date + ' ' + time.isha,
          'YYYY-MM-DD h:mm A',
          data.params.timezone,
        )
        .toDate();

      expectWithinRange(p.fajr, testFajr, variance);
      expectWithinRange(p.sunrise, testSunrise, variance);
      expectWithinRange(p.dhuhr, testDhuhr, variance);
      expectWithinRange(p.asr, testAsr, variance);

      // Maghrib and isha must also match the fixture within tolerance
      expectWithinRange(p.maghrib, testMaghrib, variance);
      expectWithinRange(p.isha, testIsha, variance);
    });
  });
});
