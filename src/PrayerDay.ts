import type SolarTime from './SolarTime.js';
import Astronomical from './Astronomical.js';
import type CalculationParameters from './CalculationParameters.js';
import {
  dateByAddingMinutes,
  dateByAddingSeconds,
  isValidDate,
  roundedMinute,
  timesInOrder,
} from './DateUtils.js';
import { shadowLength } from './Madhab.js';

// Moonsighting Committee applies a special 1/7 night-fraction rule at high
// latitudes (>= 55°), where angle-based Fajr/Isha may not exist.
const HIGH_LATITUDE_THRESHOLD = 55;

export interface PrayerDay {
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  sunset: Date;
  maghrib: Date;
  isha: Date;
}

/** Calculate one solar day without attempting polar resolution. */
export function calculatePrayerDay(
  solarTime: SolarTime,
  parameters: CalculationParameters,
): PrayerDay | null {
  const coordinates = solarTime.observer;
  const dhuhrTime = solarTime.utcDate(solarTime.transit);
  const sunriseTime = solarTime.utcDate(solarTime.sunrise);
  const sunsetTime = solarTime.utcDate(solarTime.sunset);
  if (
    !isValidDate(dhuhrTime) ||
    !isValidDate(sunriseTime) ||
    !isValidDate(sunsetTime)
  ) {
    return null;
  }

  // The night requires tomorrow's sunrise, even if seasonal adjustments
  // could produce twilight times without it. Tomorrow's sunset is optional.
  const tomorrowSolarTime = solarTime.nextDay();
  const tomorrowSunrise = tomorrowSolarTime.utcDate(tomorrowSolarTime.sunrise);
  if (!isValidDate(tomorrowSunrise)) {
    return null;
  }
  const night = (tomorrowSunrise.getTime() - sunsetTime.getTime()) / 1000;
  const asrTime = solarTime.utcDate(
    solarTime.afternoon(shadowLength(parameters.madhab)),
  );

  // Moonsighting Committee uses seasonal limits instead of night portions.
  const seasonal = parameters.method === 'MoonsightingCommittee';
  let safeFajr: Date;
  let safeIsha: Date;
  if (!seasonal) {
    const nightPortions = parameters.nightPortions(coordinates);
    safeFajr = dateByAddingSeconds(sunriseTime, -nightPortions.fajr * night);
    safeIsha = dateByAddingSeconds(sunsetTime, nightPortions.isha * night);
  } else {
    const { year, dayOfYear } = solarTime.localDate;
    safeFajr = Astronomical.seasonAdjustedMorningTwilight(
      coordinates.latitude,
      dayOfYear,
      year,
      sunriseTime,
    );
    safeIsha = Astronomical.seasonAdjustedEveningTwilight(
      coordinates.latitude,
      dayOfYear,
      year,
      sunsetTime,
      parameters.shafaq,
    );
  }

  const useSeventh =
    seasonal && coordinates.latitude >= HIGH_LATITUDE_THRESHOLD;
  let fajrTime = useSeventh
    ? dateByAddingSeconds(sunriseTime, -night / 7)
    : solarTime.utcDate(solarTime.hourAngle(-parameters.fajrAngle, false));

  if (!timesInOrder(fajrTime, sunriseTime) || safeFajr > fajrTime) {
    fajrTime = safeFajr;
  }

  let ishaTime: Date;
  if (parameters.ishaInterval > 0) {
    ishaTime = dateByAddingMinutes(sunsetTime, parameters.ishaInterval);
  } else {
    ishaTime = useSeventh
      ? dateByAddingSeconds(sunsetTime, night / 7)
      : solarTime.utcDate(solarTime.hourAngle(-parameters.ishaAngle, true));

    if (!timesInOrder(sunsetTime, ishaTime) || safeIsha < ishaTime) {
      ishaTime = safeIsha;
    }
  }

  let maghribTime = sunsetTime;
  if (parameters.maghribAngle) {
    const angleBasedMaghrib = solarTime.utcDate(
      solarTime.hourAngle(-parameters.maghribAngle, true),
    );
    if (sunsetTime < angleBasedMaghrib && ishaTime > angleBasedMaghrib) {
      maghribTime = angleBasedMaghrib;
    }
  }

  const adjusted = (
    time: Date,
    name: keyof CalculationParameters['adjustments'],
  ) => {
    const minutes =
      (parameters.adjustments[name] || 0) +
      (parameters.methodAdjustments[name] || 0);
    return roundedMinute(
      dateByAddingMinutes(time, minutes),
      parameters.rounding,
    );
  };
  const day: PrayerDay = {
    fajr: adjusted(fajrTime, 'fajr'),
    sunrise: adjusted(sunriseTime, 'sunrise'),
    dhuhr: adjusted(dhuhrTime, 'dhuhr'),
    asr: adjusted(asrTime, 'asr'),
    sunset: roundedMinute(sunsetTime, parameters.rounding),
    maghrib: adjusted(maghribTime, 'maghrib'),
    isha: adjusted(ishaTime, 'isha'),
  };

  // The gap is checked on the times a caller receives, after adjustments.
  const isValid =
    timesInOrder(day.fajr, day.sunrise) &&
    timesInOrder(day.sunrise, day.dhuhr) &&
    timesInOrder(day.dhuhr, day.asr) &&
    timesInOrder(day.asr, day.maghrib) &&
    timesInOrder(day.maghrib, day.isha);

  return isValid ? day : null;
}

/** Relabel a substitute day by whole UTC days, independent of the device time zone. */
export function shiftPrayerDay(day: PrayerDay, days: number): PrayerDay {
  if (days === 0) {
    return day;
  }

  const seconds = days * 86400;
  return {
    fajr: dateByAddingSeconds(day.fajr, seconds),
    sunrise: dateByAddingSeconds(day.sunrise, seconds),
    dhuhr: dateByAddingSeconds(day.dhuhr, seconds),
    asr: dateByAddingSeconds(day.asr, seconds),
    sunset: dateByAddingSeconds(day.sunset, seconds),
    maghrib: dateByAddingSeconds(day.maghrib, seconds),
    isha: dateByAddingSeconds(day.isha, seconds),
  };
}
