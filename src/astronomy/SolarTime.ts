import Astronomical from './Astronomical.js';
import Coordinates from '../models/Coordinates.js';
import { dayOfYear } from '../utils/DateUtils.js';
import { degreesToRadians, radiansToDegrees } from '../utils/MathUtils.js';
import SolarCoordinates from './SolarCoordinates.js';

const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;
const MILLISECONDS_PER_DAY = 24 * MILLISECONDS_PER_HOUR;

/* The sun's transit, rising and setting for one solar day at a location.
   Times are in hours from 0h UTC on the UTC day of the expected transit (see
   `utcDate`).

   Use `SolarTime.forDate` to get the solar day for a calendar date, and
   `nextDay` for the day after. */
export default class SolarTime {
  readonly observer: Readonly<Coordinates>;
  readonly solar: SolarCoordinates;
  readonly prevSolar: SolarCoordinates;
  readonly nextSolar: SolarCoordinates;
  readonly approxTransit: number;
  readonly transit: number;
  readonly sunrise: number;
  readonly sunset: number;

  // The expected transit and the start of its UTC day, in milliseconds
  // since the epoch
  private readonly expectedTransit: number;
  private readonly startOfDay: number;
  private readonly sunriseElevation: number;
  private readonly sunsetElevation: number;

  /* The solar day for `date` at the location. This is the only place a
     calendar date is used: the date's year, month and day become local noon
     at the location's UTC offset. */
  static forDate(
    date: Date,
    coordinates: Coordinates,
    sunriseElevation = 0,
    sunsetElevation = 0,
  ) {
    // setUTCFullYear preserves years 0–99, which Date.UTC maps to 1900–1999.
    const noonUTC = new Date(12 * MILLISECONDS_PER_HOUR);
    noonUTC.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());

    // Copy the coordinates so later edits by the caller can't change Sunnah times.
    // The constructor also normalizes longitude before we calculate local noon,
    // even for a plain object or a longitude reassigned after construction.
    const observer = new Coordinates(
      coordinates.latitude,
      coordinates.longitude,
      coordinates.utcOffset,
    );
    const localNoon =
      noonUTC.getTime() - SolarTime.utcOffset(observer) * MILLISECONDS_PER_HOUR;
    return new SolarTime(
      localNoon,
      observer,
      sunriseElevation,
      sunsetElevation,
    );
  }

  /* Without a UTC offset the location keeps local mean time, which is what
     the longitude alone implies. */
  private static utcOffset(coordinates: Coordinates) {
    return coordinates.utcOffset ?? coordinates.longitude / 15;
  }

  /* The transit nearest `expectedTransit` is used. */
  private constructor(
    expectedTransit: number,
    coordinates: Coordinates,
    sunriseElevation: number,
    sunsetElevation: number,
  ) {
    const startOfDay =
      Math.floor(expectedTransit / MILLISECONDS_PER_DAY) * MILLISECONDS_PER_DAY;
    const day = new Date(startOfDay);
    const expectedTransitHours =
      (expectedTransit - startOfDay) / MILLISECONDS_PER_HOUR;

    const julianDay = Astronomical.julianDay(
      day.getUTCFullYear(),
      day.getUTCMonth() + 1,
      day.getUTCDate(),
      0,
    );

    this.observer = coordinates;
    this.expectedTransit = expectedTransit;
    this.startOfDay = startOfDay;
    this.sunriseElevation = sunriseElevation;
    this.sunsetElevation = sunsetElevation;
    this.solar = new SolarCoordinates(julianDay);
    this.prevSolar = new SolarCoordinates(julianDay - 1);
    this.nextSolar = new SolarCoordinates(julianDay + 1);

    const transitHours = (m0: number) =>
      Astronomical.correctedTransit(
        m0,
        coordinates.longitude,
        this.solar.apparentSiderealTime,
        this.solar.rightAscension,
        this.prevSolar.rightAscension,
        this.nextSolar.rightAscension,
      );

    // The approximate transit can be off by a few seconds, so correct the
    // transits on both sides of the expected time and keep the nearer one
    let m0Before = Astronomical.approximateTransit(
      coordinates.longitude,
      this.solar.apparentSiderealTime,
      this.solar.rightAscension,
      expectedTransitHours / 24,
    );
    if (m0Before * 24 > expectedTransitHours) {
      m0Before -= 1;
    }
    const m0After = m0Before + 1;
    const transitBefore = transitHours(m0Before);
    const transitAfter = transitHours(m0After);
    if (
      Math.abs(transitBefore - expectedTransitHours) <=
      Math.abs(transitAfter - expectedTransitHours)
    ) {
      this.approxTransit = m0Before;
      this.transit = transitBefore;
    } else {
      this.approxTransit = m0After;
      this.transit = transitAfter;
    }

    /* Standard altitude of the Sun at apparent rising and setting, accounting
       for refraction (0°34') and the semidiameter (0°16'), from Astronomical
       Algorithms page 101. As in the text and in published prayer time
       tables, the Sun's parallax (8.8", about 1 second) is not included. */
    const solarAltitude = -50.0 / 60.0;
    // An observer elevated above the horizon sees the Sun rise earlier and set
    // later, since the visible horizon is lower and the Sun's rays are
    // refracted further.
    const sunriseAltitude =
      solarAltitude - Astronomical.elevationCorrection(sunriseElevation);
    const sunsetAltitude =
      solarAltitude - Astronomical.elevationCorrection(sunsetElevation);

    this.sunrise = this.hourAngle(sunriseAltitude, false);
    this.sunset = this.hourAngle(sunsetAltitude, true);
  }

  /* The following solar day */
  nextDay() {
    return this.addingDays(1);
  }

  /* The solar day a number of days away. A solar day is within about 30
     seconds of 24 hours, so even half a year away the transit nearest this
     one plus that many days is still that day's. */
  addingDays(days: number) {
    return new SolarTime(
      this.startOfDay +
        this.transit * MILLISECONDS_PER_HOUR +
        days * MILLISECONDS_PER_DAY,
      this.observer,
      this.sunriseElevation,
      this.sunsetElevation,
    );
  }

  /* The same solar day at another latitude */
  atLatitude(latitude: number) {
    return new SolarTime(
      this.expectedTransit,
      new Coordinates(
        latitude,
        this.observer.longitude,
        this.observer.utcOffset,
      ),
      this.sunriseElevation,
      this.sunsetElevation,
    );
  }

  // Read the location's calendar fields directly. Reconstructing a Date
  // in the device zone could skip a day that exists at the observer.
  get localDate() {
    const local = new Date(
      this.expectedTransit +
        SolarTime.utcOffset(this.observer) * MILLISECONDS_PER_HOUR,
    );
    const year = local.getUTCFullYear();
    return {
      year,
      dayOfYear: dayOfYear(year, local.getUTCMonth(), local.getUTCDate()),
    };
  }

  /* The time `hours` after 0h UTC on this solar day's UTC day */
  utcDate(hours: number) {
    // Floor to whole seconds. Compare in hours because multiplying an exact
    // second (e.g. -61 / 3600) by 3600 can put it just below that second.
    const nearest = Math.round(hours * 3600);
    const seconds = hours < nearest / 3600 ? nearest - 1 : nearest;
    return new Date(this.startOfDay + seconds * 1000);
  }

  hourAngle(angle: number, afterTransit: boolean) {
    return Astronomical.correctedHourAngle(
      this.approxTransit,
      angle,
      this.observer,
      afterTransit,
      this.solar.apparentSiderealTime,
      this.solar.rightAscension,
      this.prevSolar.rightAscension,
      this.nextSolar.rightAscension,
      this.solar.declination,
      this.prevSolar.declination,
      this.nextSolar.declination,
    );
  }

  afternoon(shadowLength: number) {
    // The noon shadow is cast when the sun is at transit, so use the
    // declination interpolated to transit rather than the one at 0h UT.
    // Transit can be up to a day away from 0h UT depending on longitude.
    const noonDeclination = Astronomical.interpolate(
      this.solar.declination,
      this.prevSolar.declination,
      this.nextSolar.declination,
      this.transit / 24,
    );
    const tangent = Math.abs(this.observer.latitude - noonDeclination);
    const inverse = shadowLength + Math.tan(degreesToRadians(tangent));
    const angle = radiansToDegrees(Math.atan(1.0 / inverse));

    // A valid afternoon time requires that the sun's disc is fully above
    // the horizon. The hourAngle calcuation is based on the midpoint of
    // the sun's disc.
    const solarAngularDiameter = 32.0 / 60.0;
    if (angle <= solarAngularDiameter / 2) {
      return NaN;
    }

    const maxAltitude = Astronomical.altitudeOfCelestialBody(
      this.observer.latitude,
      noonDeclination,
      0,
    );

    // Confirm the sun's maximum altitude on this day actually reaches the computed angle.
    if (maxAltitude < angle) {
      return NaN;
    }

    // Confirm the resulting time is after solar transit (noon) to ensure this is afternoon.
    const result = this.hourAngle(angle, true);
    if (result <= this.transit) {
      return NaN;
    }

    return result;
  }
}
