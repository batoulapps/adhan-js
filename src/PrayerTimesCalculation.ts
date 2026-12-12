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

// Minimum gap enforced after the minute adjustments are applied. One minute is
// enough to keep consecutive prayers in distinct displayed minutes once the
// result is rounded, without rejecting legitimate high-latitude days where two
// prayers really are a few minutes apart.
const MIN_ADJUSTED_GAP_MS = 60 * 1000;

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

  // Final ordering guard: if any consecutive pair of valid times is out of order or
  // closer than 5 minutes, the result is in an invalid state we cannot handle, most
  // likely due to polar circle issues. Report a single all-or-nothing invalid result
  // so callers can't accidentally read a subset of the fields.
  const isValid =
    timesInOrder(fajrTime, sunriseTime) &&
    timesInOrder(sunriseTime, dhuhrTime) &&
    timesInOrder(dhuhrTime, asrTime) &&
    timesInOrder(asrTime, maghribTime) &&
    timesInOrder(maghribTime, ishaTime);

  if (!isValid) {
    return { isValid: false };
  }

  // The minute adjustments are applied on top of the times guarded above, and a
  // method's own adjustments can move a prayer into its neighbour: Moonsighting
  // Committee shifts dhuhr by +5 and maghrib by +3 (see CalculationMethod), and at
  // high latitudes the calculated gap between dhuhr and asr can be a few minutes, so
  // the shift alone can close it. Guard the adjusted times as well, requiring a full
  // minute between consecutive prayers. A minute survives minute rounding, which
  // moves a time by at most 30 seconds, so callers never see two prayers land in the
  // same displayed minute.
  const adjustedFajr = dateByAddingMinutes(fajrTime, fajrAdjustment);
  const adjustedSunrise = dateByAddingMinutes(sunriseTime, sunriseAdjustment);
  const adjustedDhuhr = dateByAddingMinutes(dhuhrTime, dhuhrAdjustment);
  const adjustedAsr = dateByAddingMinutes(asrTime, asrAdjustment);
  const adjustedMaghrib = dateByAddingMinutes(maghribTime, maghribAdjustment);
  const adjustedIsha = dateByAddingMinutes(ishaTime, ishaAdjustment);

  const adjustmentsKeepOrder =
    timesInOrder(adjustedFajr, adjustedSunrise, MIN_ADJUSTED_GAP_MS) &&
    timesInOrder(adjustedSunrise, adjustedDhuhr, MIN_ADJUSTED_GAP_MS) &&
    timesInOrder(adjustedDhuhr, adjustedAsr, MIN_ADJUSTED_GAP_MS) &&
    timesInOrder(adjustedAsr, adjustedMaghrib, MIN_ADJUSTED_GAP_MS) &&
    timesInOrder(adjustedMaghrib, adjustedIsha, MIN_ADJUSTED_GAP_MS);

  if (!adjustmentsKeepOrder) {
    return { isValid: false };
  }

  return {
    isValid: true,
    fajr: roundedMinute(adjustedFajr, calculationParameters.rounding),
    sunrise: roundedMinute(adjustedSunrise, calculationParameters.rounding),
    dhuhr: roundedMinute(adjustedDhuhr, calculationParameters.rounding),
    asr: roundedMinute(adjustedAsr, calculationParameters.rounding),
    sunset: roundedMinute(sunsetTime, calculationParameters.rounding),
    maghrib: roundedMinute(adjustedMaghrib, calculationParameters.rounding),
    isha: roundedMinute(adjustedIsha, calculationParameters.rounding),
  };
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
