import Astronomical from '../src/astronomy/Astronomical.js';
import Coordinates from '../src/models/Coordinates.js';
import SolarTime from '../src/astronomy/SolarTime.js';
import SolarCoordinates from '../src/astronomy/SolarCoordinates.js';
import { unwindAngle } from '../src/utils/MathUtils.js';
import { dayOfYear, roundedMinute } from '../src/utils/DateUtils.js';
import { expect, test } from 'vitest';

test('Calculate solar coordinate values', () => {
  // values from Astronomical Algorithms page 165

  let jd = Astronomical.julianDay(1992, 10, 13);
  let solar = new SolarCoordinates(jd);

  let T = Astronomical.julianCentury(jd);
  let L0 = Astronomical.meanSolarLongitude(T);
  let E0 = Astronomical.meanObliquityOfTheEcliptic(T);
  const Eapp = Astronomical.apparentObliquityOfTheEcliptic(T, E0);
  const M = Astronomical.meanSolarAnomaly(T);
  const C = Astronomical.solarEquationOfTheCenter(T, M);
  const Lambda = Astronomical.apparentSolarLongitude(T, L0);
  const Delta = solar.declination;
  const Alpha = unwindAngle(solar.rightAscension);

  expect(T).toBeCloseTo(-0.072183436, 9);
  expect(L0).toBeCloseTo(201.8072, 4);
  expect(E0).toBeCloseTo(23.44023, 4);
  expect(Eapp).toBeCloseTo(23.43999, 4);
  expect(M).toBeCloseTo(278.99397, 4);
  expect(C).toBeCloseTo(-1.89732, 4);
  expect(Lambda).toBeCloseTo(199.90895, 4);
  expect(Delta).toBeCloseTo(-7.78507, 4);
  expect(Alpha).toBeCloseTo(198.38083, 4);

  // values from Astronomical Algorithms page 88

  jd = Astronomical.julianDay(1987, 4, 10);
  solar = new SolarCoordinates(jd);
  T = Astronomical.julianCentury(jd);

  const Theta0 = Astronomical.meanSiderealTime(T);
  const Thetaapp = solar.apparentSiderealTime;
  const Omega = Astronomical.ascendingLunarNodeLongitude(T);
  E0 = Astronomical.meanObliquityOfTheEcliptic(T);
  L0 = Astronomical.meanSolarLongitude(T);
  const Lp = Astronomical.meanLunarLongitude(T);
  const dPsi = Astronomical.nutationInLongitude(T, L0, Lp, Omega);
  const dE = Astronomical.nutationInObliquity(T, L0, Lp, Omega);
  const E = E0 + dE;

  expect(Theta0).toBeCloseTo(197.693195, 5);
  expect(Thetaapp).toBeCloseTo(197.6922295833, 3);

  // values from Astronomical Algorithms page 148

  expect(Omega).toBeCloseTo(11.2531, 3);
  expect(dPsi).toBeCloseTo(-0.0010522, 3);
  expect(dE).toBeCloseTo(0.0026230556, 4);
  expect(E0).toBeCloseTo(23.4409463889, 5);
  expect(E).toBeCloseTo(23.4435694444, 4);
});

test('Calculate the Altitude Of Celestial Body', () => {
  const Phi = 38 + 55 / 60 + 17.0 / 3600;
  const Delta = -6 - 43 / 60 - 11.61 / 3600;
  const H = 64.352133;
  const altitude = Astronomical.altitudeOfCelestialBody(Phi, Delta, H);
  expect(altitude).toBeCloseTo(15.1249, 3);
});

test('Calculate the Transit and Hour Angle', () => {
  // values from Astronomical Algorithms page 103
  const longitude = -71.0833;
  const Theta = 177.74208;
  const Alpha1 = 40.68021;
  const Alpha2 = 41.73129;
  const Alpha3 = 42.78204;
  const m0 = Astronomical.approximateTransit(longitude, Theta, Alpha2);

  expect(m0).toBeCloseTo(0.81965, 4);

  const transit =
    Astronomical.correctedTransit(
      m0,
      longitude,
      Theta,
      Alpha2,
      Alpha1,
      Alpha3,
    ) / 24;

  expect(transit).toBeCloseTo(0.8198, 4);

  const Delta1 = 18.04761;
  const Delta2 = 18.44092;
  const Delta3 = 18.82742;
  const coordinates = new Coordinates(42.3333, longitude);

  const rise =
    Astronomical.correctedHourAngle(
      m0,
      -0.5667,
      coordinates,
      false,
      Theta,
      Alpha2,
      Alpha1,
      Alpha3,
      Delta2,
      Delta1,
      Delta3,
    ) / 24;
  expect(rise).toBeCloseTo(0.51766, 4);
});

test('calculate Solar Time values', () => {
  // Comparison values generated from http://aa.usno.navy.mil/rstt/onedaytable?form=1&ID=AA&year=2015&month=7&day=12&state=NC&place=raleigh
  const coordinates = new Coordinates(35 + 47 / 60, -78 - 39 / 60);
  const solar = SolarTime.forDate(new Date(2015, 6, 12), coordinates);

  const utc = (hours: number) =>
    roundedMinute(solar.utcDate(hours)).toISOString();
  expect(utc(solar.hourAngle(-6, false))).toBe('2015-07-12T09:38:00.000Z');
  expect(utc(solar.sunrise)).toBe('2015-07-12T10:08:00.000Z');
  expect(utc(solar.transit)).toBe('2015-07-12T17:20:00.000Z');
  expect(utc(solar.sunset)).toBe('2015-07-13T00:32:00.000Z');
  expect(utc(solar.hourAngle(-6, true))).toBe('2015-07-13T01:02:00.000Z');
  expect(solar.hourAngle(-36, true)).toBeNaN();
});

test('hour angle converges near the lower culmination', () => {
  // Reference times are when the Sun's geometric altitude reaches the angle,
  // computed with JPL DE440 (Skyfield). On these nights the Sun only just
  // reaches the angle, where a single correction of the approximate time
  // left the result about 3 minutes off.
  const cases: [Coordinates, Date, number, boolean, number][] = [
    // Anchorage, Fajr at 18°
    [
      new Coordinates(61.2181, -149.9003),
      new Date(2024, 7, 25),
      -18,
      false,
      10.56005,
    ],
    // Glasgow, Isha at 18°
    [
      new Coordinates(55.8642, -4.2518),
      new Date(2028, 7, 9),
      -18,
      true,
      23.59859,
    ],
  ];
  cases.forEach(([coordinates, date, angle, afterTransit, reference]) => {
    const solar = SolarTime.forDate(date, coordinates);
    const errorSeconds =
      (solar.hourAngle(angle, afterTransit) - reference) * 3600;
    expect(Math.abs(errorSeconds)).toBeLessThan(10);
  });
});

test('verify Right Ascension Edge Case', () => {
  const coordinates = new Coordinates(35 + 47 / 60, -78 - 39 / 60);
  const solar = [];
  for (let i = 0; i <= 365; i++) {
    solar.push(SolarTime.forDate(new Date(2016, 0, i), coordinates));
  }

  for (let i = 1; i < solar.length; i++) {
    const time = solar[i];
    const previousTime = solar[i - 1];
    expect(Math.abs(time.transit - previousTime.transit)).toBeLessThan(1 / 60);
    expect(Math.abs(time.sunrise - previousTime.sunrise)).toBeLessThan(2 / 60);
    expect(Math.abs(time.sunset - previousTime.sunset)).toBeLessThan(2 / 60);
  }
});

test('verify the correct calendar date is being used for calculations', () => {
  // generated from http://aa.usno.navy.mil/data/docs/RS_OneYear.php for KUKUIHAELE, HAWAII
  const coordinates = new Coordinates(20 + 7 / 60, -155 - 34 / 60);
  const day1solar = SolarTime.forDate(new Date(2015, 3, 2), coordinates);
  const day2solar = SolarTime.forDate(new Date(2015, 3, 3), coordinates);

  expect(
    roundedMinute(day1solar.utcDate(day1solar.sunrise)).toISOString(),
  ).toBe('2015-04-02T16:15:00.000Z');
  expect(
    roundedMinute(day2solar.utcDate(day2solar.sunrise)).toISOString(),
  ).toBe('2015-04-03T16:14:00.000Z');
});

test('interpolate a value given previous and next values along with an interpolation factor', () => {
  const interpolatedValue = Astronomical.interpolate(
    0.877366,
    0.884226,
    0.870531,
    4.35 / 24,
  );
  expect(interpolatedValue).toBeCloseTo(0.876125, 5);

  const i1 = Astronomical.interpolate(1, -1, 3, 0.6);
  expect(i1).toBeCloseTo(2.2, 5);

  const i2 = Astronomical.interpolateAngles(1, -1, 3, 0.6);
  expect(i2).toBeCloseTo(2.2, 5);

  const i3 = Astronomical.interpolateAngles(1, 359, 3, 0.6);
  expect(i3).toBeCloseTo(2.2, 5);
});

test('calculate the Julian day for a given Gregorian date', () => {
  // Comparison values generated from http://aa.usno.navy.mil/data/docs/JulianDate.php
  expect(Astronomical.julianDay(2010, 1, 2)).toBe(2455198.5);
  expect(Astronomical.julianDay(2011, 2, 4)).toBe(2455596.5);
  expect(Astronomical.julianDay(2012, 3, 6)).toBe(2455992.5);
  expect(Astronomical.julianDay(2013, 4, 8)).toBe(2456390.5);
  expect(Astronomical.julianDay(2014, 5, 10)).toBe(2456787.5);
  expect(Astronomical.julianDay(2015, 6, 12)).toBe(2457185.5);
  expect(Astronomical.julianDay(2016, 7, 14)).toBe(2457583.5);
  expect(Astronomical.julianDay(2017, 8, 16)).toBe(2457981.5);
  expect(Astronomical.julianDay(2018, 9, 18)).toBe(2458379.5);
  expect(Astronomical.julianDay(2019, 10, 20)).toBe(2458776.5);
  expect(Astronomical.julianDay(2020, 11, 22)).toBe(2459175.5);
  expect(Astronomical.julianDay(2021, 12, 24)).toBe(2459572.5);

  const jdVal = 2457215.67708333;
  expect(Astronomical.julianDay(2015, 7, 12, 4.25)).toBeCloseTo(jdVal, 5);

  expect(Astronomical.julianDay(2015, 7, 12, 8.0)).toBeCloseTo(
    2457215.833333,
    5,
  );
  expect(Astronomical.julianDay(1992, 10, 13, 0.0)).toBeCloseTo(2448908.5, 5);

  const j1 = Astronomical.julianDay(2010, 1, 3);
  const j2 = Astronomical.julianDay(2010, 1, 1, 48);
  expect(j1).toBe(j2);
});

test('get the day of the year for a date', () => {
  expect(dayOfYear(2015, 0, 1)).toBe(1);
  expect(dayOfYear(2015, 11, 31)).toBe(365);
  expect(dayOfYear(2016, 11, 31)).toBe(366);
  expect(dayOfYear(2015, 1, 1)).toBe(32);
});

test('verify approximateTransit near the International Date Line', () => {
  // For longitude ~177.24°E on Dec 1, 2025, solar transit falls just after UTC midnight.
  // The raw formula produces a tiny negative number that normalizeToScale wraps to ~1.
  // The fix should detect this and return a value near 0, not near 1.
  const longitude = 177.24;
  const jd = Astronomical.julianDay(2025, 12, 1);
  const solar = new SolarCoordinates(jd);
  const m0 = Astronomical.approximateTransit(
    longitude,
    solar.apparentSiderealTime,
    solar.rightAscension,
  );
  // Transit should be near 0 (just after UTC midnight), not near 1 (just before UTC midnight).
  // A small negative value (floating-point rounding) is acceptable; what matters is that
  // m0 was not incorrectly wrapped to ~1 by normalizeToScale.
  expect(m0).toBeGreaterThan(-0.01);
  expect(m0).toBeLessThan(0.1);
});

test('verify Right Ascension Edge Case near the International Date Line', () => {
  // Coordinates near the International Date Line (Fiji region, longitude ~177.24°E)
  const coordinates = new Coordinates(42.74674252600066, 177.2401196144623);
  const solar = [];
  // Iterate over a full year starting Nov 1, 2025
  for (let i = 0; i <= 365; i++) {
    const date = new Date(2025, 10, 1); // Nov 1, 2025
    date.setDate(date.getDate() + i);
    solar.push(SolarTime.forDate(date, coordinates));
  }

  for (let i = 1; i < solar.length; i++) {
    const time = solar[i];
    const previousTime = solar[i - 1];
    expect(Math.abs(time.transit - previousTime.transit)).toBeLessThan(1 / 60);
    expect(Math.abs(time.sunrise - previousTime.sunrise)).toBeLessThan(2 / 60);
    expect(Math.abs(time.sunset - previousTime.sunset)).toBeLessThan(2 / 60);
  }
});

// Skyfield 1.55, almanac.find_transits, JPL DE440s, WGS84 at the
// equator and sea level. UTC instants, before prayer adjustments. Allow
// two seconds for the solar model and predicted Earth rotation (UT1).
function expectTransit(solar: SolarTime, reference: string) {
  const instant = solar.utcDate(0).getTime() + solar.transit * 3600000;
  expect(Math.abs(instant - Date.parse(reference))).toBeLessThan(2000);
  return instant;
}

test('chooses the closer of two transits nearly 12 hours from noon', () => {
  const solar = SolarTime.forDate(
    new Date(2027, 8, 13),
    new Coordinates(0, 89.025, -6),
  );
  const earlier = expectTransit(
    solar.addingDays(-1),
    '2027-09-13T05:59:59.457Z',
  );
  const later = expectTransit(solar, '2027-09-14T05:59:38.068Z');
  const noon = Date.UTC(2027, 8, 13, 18);
  expect(later - noon).toBeLessThan(noon - earlier);
});

test('steps through both transits on the same UTC date', () => {
  const solar = SolarTime.forDate(
    new Date(2027, 8, 13),
    new Coordinates(0, 179, 0),
  );
  const earlier = expectTransit(solar, '2027-09-13T00:00:10.790Z');
  const later = expectTransit(solar.nextDay(), '2027-09-13T23:59:49.421Z');
  // Within the model's uncertainty, test the choice using the model's
  // own full-precision instants. Whole seconds would give a tie.
  const noon = Date.UTC(2027, 8, 13, 12);
  expect(noon - earlier).toBeLessThan(later - noon);
});

test('steps over a UTC date without a transit', () => {
  const coordinates = new Coordinates(0, 179, 0);
  const solar = SolarTime.forDate(new Date(2027, 11, 17), coordinates);
  expectTransit(solar.addingDays(-1), '2027-12-16T23:59:42.831Z');
  expectTransit(solar, '2027-12-18T00:00:12.066Z');
  expectTransit(
    SolarTime.forDate(new Date(2027, 11, 18), coordinates),
    '2027-12-18T00:00:12.066Z',
  );
  expectTransit(solar.nextDay(), '2027-12-19T00:00:41.496Z');
});

test('UTC date conversion preserves years below 100 and day overflow', () => {
  const date = new Date(2000, 11, 31);
  date.setFullYear(99);
  const solar = SolarTime.forDate(date, new Coordinates(0, 0, 0));
  expect(solar.utcDate(0).toISOString()).toBe('0099-12-31T00:00:00.000Z');
  expect(solar.utcDate(24).toISOString()).toBe('0100-01-01T00:00:00.000Z');
  date.setFullYear(0, 2, 1);
  const march = SolarTime.forDate(date, new Coordinates(0, 0, 0));
  expect(march.utcDate(-1).toISOString()).toBe('0000-02-29T23:00:00.000Z');
});

test.each([
  [15.199, '15:11:56'],
  [1.0084, '01:00:30'],
  [1.0083, '01:00:29'],
  [2.1, '02:06:00'],
  [3.5, '03:30:00'],
] as const)(
  'converts %s hours from UTC midnight to whole seconds',
  (hours, time) => {
    const solar = SolarTime.forDate(
      new Date(2027, 0, 1),
      new Coordinates(0, 0, 0),
    );
    expect(solar.utcDate(hours).toISOString()).toBe(`2027-01-01T${time}.000Z`);
  },
);

test('UTC conversion keeps exact seconds and floors fractional seconds across midnight', () => {
  const solar = SolarTime.forDate(
    new Date(1970, 0, 1),
    new Coordinates(0, 0, 0),
  );
  for (const seconds of [-61, -0.1, 0, 1.9, 43201, 86399.999, 86400, 90001]) {
    expect(solar.utcDate(seconds / 3600).getTime()).toBe(
      Math.floor(seconds) * 1000,
    );
  }
  expect(solar.utcDate(NaN).getTime()).toBeNaN();
});

test('approximate transit nearest the expected transit', () => {
  // With these values the transit falls at 0.98 of the UTC day
  expect(Astronomical.approximateTransit(0, 0, 352.8, 0.6)).toBeCloseTo(
    0.98,
    4,
  );
  // Near the start of the day, the previous day's transit is nearer
  expect(Astronomical.approximateTransit(0, 0, 352.8, 0.01)).toBeCloseTo(
    -0.02,
    4,
  );
  // Near the end of the day, the next day's transit is nearer
  expect(Astronomical.approximateTransit(0, 0, 7.2, 0.99)).toBeCloseTo(1.02, 4);
});

test('calculate the days since the winter or summer solstice', () => {
  expect(Astronomical.daysSinceSolstice(dayOfYear(2016, 0, 1), 2016, 1)).toBe(
    11,
  );
  expect(Astronomical.daysSinceSolstice(dayOfYear(2015, 11, 31), 2015, 1)).toBe(
    10,
  );
  expect(Astronomical.daysSinceSolstice(dayOfYear(2016, 11, 31), 2016, 1)).toBe(
    10,
  );
  expect(Astronomical.daysSinceSolstice(dayOfYear(2016, 11, 21), 2016, 1)).toBe(
    0,
  );
  expect(Astronomical.daysSinceSolstice(dayOfYear(2016, 11, 22), 2016, 1)).toBe(
    1,
  );
  expect(Astronomical.daysSinceSolstice(dayOfYear(2016, 2, 1), 2016, 1)).toBe(
    71,
  );
  expect(Astronomical.daysSinceSolstice(dayOfYear(2015, 2, 1), 2015, 1)).toBe(
    70,
  );
  expect(Astronomical.daysSinceSolstice(dayOfYear(2016, 11, 20), 2016, 1)).toBe(
    365,
  );
  expect(Astronomical.daysSinceSolstice(dayOfYear(2015, 11, 20), 2015, 1)).toBe(
    364,
  );

  expect(Astronomical.daysSinceSolstice(dayOfYear(2015, 5, 21), 2015, -1)).toBe(
    0,
  );
  expect(Astronomical.daysSinceSolstice(dayOfYear(2016, 5, 21), 2016, -1)).toBe(
    0,
  );
  expect(Astronomical.daysSinceSolstice(dayOfYear(2015, 5, 20), 2015, -1)).toBe(
    364,
  );
  expect(Astronomical.daysSinceSolstice(dayOfYear(2016, 5, 20), 2016, -1)).toBe(
    365,
  );
});
