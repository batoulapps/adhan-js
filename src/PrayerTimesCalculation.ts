import SolarTime from './SolarTime.js';
import TimeComponents from './TimeComponents.js';
import Astronomical from './Astronomical.js';
import type CalculationParameters from './CalculationParameters.js';
import type Coordinates from './Coordinates.js';
import {
  dateByAddingDays,
  dateByAddingMinutes,
  dateByAddingSeconds,
  dayOfYear,
  roundedMinute,
  timesInOrder,
} from './DateUtils.js';
import { shadowLength } from './Madhab.js';

// Moonsighting Committee applies a special 1/7 night-fraction rule at high
// latitudes (>= 55°), where angle-based Fajr/Isha may not exist.
const HIGH_LATITUDE_THRESHOLD = 55;

export interface ValidPrayerTimesResult {
  isValid: true;
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  sunset: Date;
  maghrib: Date;
  isha: Date;
}

export interface InvalidPrayerTimesResult {
  isValid: false;
}

export type PrayerTimesResult =
  | ValidPrayerTimesResult
  | InvalidPrayerTimesResult;

/**
 * Computes prayer times for a single day of solar geometry, with no
 * awareness of polar circle resolution. `date` is used both for the solar
 * geometry and for labeling the returned times; if any of them can't be
 * computed or end up out of order, every field is set to an invalid `Date`
 * (see `isValid`).
 */
export function computePrayerTimesForDay(
  coordinates: Coordinates,
  date: Date,
  calculationParameters: CalculationParameters,
): PrayerTimesResult {
  const { sunrise: sunriseElevation, sunset: sunsetElevation } =
    calculationParameters.horizonElevations();
  // Elevation only changes sunrise and sunset. Twilight angles for
  // Fajr and Isha are not adjusted. See ELEVATION.md for details.
  const solarTime = new SolarTime(
    date,
    coordinates,
    sunriseElevation,
    sunsetElevation,
  );
  const tomorrow = dateByAddingDays(date, 1);
  const tomorrowSolarTime = new SolarTime(
    tomorrow,
    coordinates,
    sunriseElevation,
    sunsetElevation,
  );

  const dhuhrTime = new TimeComponents(solarTime.transit).utcDate(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const sunriseTime = new TimeComponents(solarTime.sunrise).utcDate(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const sunsetTime = new TimeComponents(solarTime.sunset).utcDate(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const asrTime = new TimeComponents(
    solarTime.afternoon(shadowLength(calculationParameters.madhab)),
  ).utcDate(date.getFullYear(), date.getMonth(), date.getDate());

  const tomorrowSunrise = new TimeComponents(tomorrowSolarTime.sunrise).utcDate(
    tomorrow.getFullYear(),
    tomorrow.getMonth(),
    tomorrow.getDate(),
  );
  const night = (Number(tomorrowSunrise) - Number(sunsetTime)) / 1000;

  let nightFraction;

  let fajrTime = new TimeComponents(
    solarTime.hourAngle(-1 * calculationParameters.fajrAngle, false),
  ).utcDate(date.getFullYear(), date.getMonth(), date.getDate());

  // special case for moonsighting committee above latitude 55
  if (
    calculationParameters.method === 'MoonsightingCommittee' &&
    coordinates.latitude >= HIGH_LATITUDE_THRESHOLD
  ) {
    nightFraction = night / 7;
    fajrTime = dateByAddingSeconds(sunriseTime, -nightFraction);
  }

  const safeFajr = (function () {
    if (calculationParameters.method === 'MoonsightingCommittee') {
      return Astronomical.seasonAdjustedMorningTwilight(
        coordinates.latitude,
        dayOfYear(date),
        date.getFullYear(),
        sunriseTime,
      );
    } else {
      const portion = calculationParameters.nightPortions().fajr;
      nightFraction = portion * night;
      return dateByAddingSeconds(sunriseTime, -nightFraction);
    }
  })();

  if (
    isNaN(fajrTime.getTime()) ||
    safeFajr > fajrTime ||
    !timesInOrder(fajrTime, sunriseTime)
  ) {
    fajrTime = safeFajr;
  }

  let ishaTime: Date;
  if (calculationParameters.ishaInterval > 0) {
    ishaTime = dateByAddingMinutes(
      sunsetTime,
      calculationParameters.ishaInterval,
    );
  } else {
    ishaTime = new TimeComponents(
      solarTime.hourAngle(-1 * calculationParameters.ishaAngle, true),
    ).utcDate(date.getFullYear(), date.getMonth(), date.getDate());

    // special case for moonsighting committee above latitude 55
    if (
      calculationParameters.method === 'MoonsightingCommittee' &&
      coordinates.latitude >= HIGH_LATITUDE_THRESHOLD
    ) {
      nightFraction = night / 7;
      ishaTime = dateByAddingSeconds(sunsetTime, nightFraction);
    }

    const safeIsha = (function () {
      if (calculationParameters.method === 'MoonsightingCommittee') {
        return Astronomical.seasonAdjustedEveningTwilight(
          coordinates.latitude,
          dayOfYear(date),
          date.getFullYear(),
          sunsetTime,
          calculationParameters.shafaq,
        );
      } else {
        const portion = calculationParameters.nightPortions().isha;
        nightFraction = portion * night;
        return dateByAddingSeconds(sunsetTime, nightFraction);
      }
    })();

    if (
      isNaN(ishaTime.getTime()) ||
      !timesInOrder(sunsetTime, ishaTime) ||
      safeIsha < ishaTime
    ) {
      ishaTime = safeIsha;
    }
  }

  let maghribTime = sunsetTime;
  if (calculationParameters.maghribAngle) {
    const angleBasedMaghrib = new TimeComponents(
      solarTime.hourAngle(-1 * calculationParameters.maghribAngle, true),
    ).utcDate(date.getFullYear(), date.getMonth(), date.getDate());
    if (sunsetTime < angleBasedMaghrib && ishaTime > angleBasedMaghrib) {
      maghribTime = angleBasedMaghrib;
    }
  }

  const fajrAdjustment =
    (calculationParameters.adjustments.fajr || 0) +
    (calculationParameters.methodAdjustments.fajr || 0);
  const sunriseAdjustment =
    (calculationParameters.adjustments.sunrise || 0) +
    (calculationParameters.methodAdjustments.sunrise || 0);
  const dhuhrAdjustment =
    (calculationParameters.adjustments.dhuhr || 0) +
    (calculationParameters.methodAdjustments.dhuhr || 0);
  const asrAdjustment =
    (calculationParameters.adjustments.asr || 0) +
    (calculationParameters.methodAdjustments.asr || 0);
  const maghribAdjustment =
    (calculationParameters.adjustments.maghrib || 0) +
    (calculationParameters.methodAdjustments.maghrib || 0);
  const ishaAdjustment =
    (calculationParameters.adjustments.isha || 0) +
    (calculationParameters.methodAdjustments.isha || 0);

  // Rounding and the method adjustments are applied before the ordering check,
  // because the times a caller receives are the adjusted ones. A method can move a
  // prayer into its neighbour: Moonsighting Committee shifts dhuhr by +5 and maghrib
  // by +3 (see CalculationMethod), and at high latitudes the calculated gap between
  // dhuhr and asr can be only a few minutes, so the shift alone can close it.
  // Rounding moves a time by up to 30 seconds on top of that. Checking the raw times
  // and then returning adjusted ones would let a schedule reach a caller with less
  // than the minimum gap between two prayers, which is exactly what the gap is for:
  // enough time to say the adhan and perform the prayer before the next one begins.
  const fajr = roundedMinute(
    dateByAddingMinutes(fajrTime, fajrAdjustment),
    calculationParameters.rounding,
  );
  const sunrise = roundedMinute(
    dateByAddingMinutes(sunriseTime, sunriseAdjustment),
    calculationParameters.rounding,
  );
  const dhuhr = roundedMinute(
    dateByAddingMinutes(dhuhrTime, dhuhrAdjustment),
    calculationParameters.rounding,
  );
  const asr = roundedMinute(
    dateByAddingMinutes(asrTime, asrAdjustment),
    calculationParameters.rounding,
  );
  const sunset = roundedMinute(sunsetTime, calculationParameters.rounding);
  const maghrib = roundedMinute(
    dateByAddingMinutes(maghribTime, maghribAdjustment),
    calculationParameters.rounding,
  );
  const isha = roundedMinute(
    dateByAddingMinutes(ishaTime, ishaAdjustment),
    calculationParameters.rounding,
  );

  // The ordering guard runs on the values above, so what it approves is what a
  // caller gets. If any consecutive pair is out of order or closer than the minimum
  // gap, the whole result is invalid: an all-or-nothing answer keeps callers from
  // reading a subset of the fields.
  const isValid =
    timesInOrder(fajr, sunrise) &&
    timesInOrder(sunrise, dhuhr) &&
    timesInOrder(dhuhr, asr) &&
    timesInOrder(asr, maghrib) &&
    timesInOrder(maghrib, isha);

  if (!isValid) {
    return { isValid: false };
  }

  return { isValid: true, fajr, sunrise, dhuhr, asr, sunset, maghrib, isha };
}

/**
 * Shifts every field of a result by a whole number of calendar days. Used to
 * relabel a polar-circle-resolved result (computed using a substitute day or
 * location) onto the originally requested date. `days` must be an integer;
 * this adds an exact `days * 86400` seconds, which only equals a calendar-day
 * shift because every field above is UTC-anchored (via `TimeComponents.utcDate`)
 * and UTC has no DST, so this stays exact regardless of the local timezone.
 */
export function shiftPrayerTimesByDays(
  result: PrayerTimesResult,
  days: number,
): PrayerTimesResult {
  if (!result.isValid || days === 0) {
    return result;
  }

  const seconds = days * 86400;
  return {
    isValid: true,
    fajr: dateByAddingSeconds(result.fajr, seconds),
    sunrise: dateByAddingSeconds(result.sunrise, seconds),
    dhuhr: dateByAddingSeconds(result.dhuhr, seconds),
    asr: dateByAddingSeconds(result.asr, seconds),
    sunset: dateByAddingSeconds(result.sunset, seconds),
    maghrib: dateByAddingSeconds(result.maghrib, seconds),
    isha: dateByAddingSeconds(result.isha, seconds),
  };
}
