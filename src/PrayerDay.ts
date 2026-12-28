import type SolarTime from './astronomy/SolarTime.js';
import Astronomical from './astronomy/Astronomical.js';
import type CalculationParameters from './models/CalculationParameters.js';
import type { PrayerAdjustments } from './models/PrayerAdjustments.js';
import {
  dateByAddingMinutes,
  dateByAddingSeconds,
  isValidDate,
  roundedMinute,
} from './utils/DateUtils.js';
import { shadowLength } from './models/Madhab.js';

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

/** Calculate a candidate using only the method's adjustments and rounding. */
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

  // The following night requires tomorrow's sunrise, even if seasonal
  // adjustments could produce twilight times without it. Tomorrow's sunset is
  // optional.
  const tomorrowSolarTime = solarTime.nextDay();
  const tomorrowSunrise = tomorrowSolarTime.utcDate(tomorrowSolarTime.sunrise);
  if (!isValidDate(tomorrowSunrise)) {
    return null;
  }
  const followingNight =
    (tomorrowSunrise.getTime() - sunsetTime.getTime()) / 1000;
  const asrTime = solarTime.utcDate(
    solarTime.afternoon(shadowLength(parameters.madhab)),
  );

  // Moonsighting Committee uses seasonal limits instead of night portions,
  // except at high latitudes where Fajr and Isha use 1/7 of their own night.
  const seasonal = parameters.method === 'MoonsightingCommittee';
  const useSeventh =
    seasonal && Math.abs(coordinates.latitude) >= HIGH_LATITUDE_THRESHOLD;
  let precedingNight = 0;
  if (!seasonal || useSeventh) {
    const yesterdaySolarTime = solarTime.addingDays(-1);
    const yesterdaySunset = yesterdaySolarTime.utcDate(
      yesterdaySolarTime.sunset,
    );
    if (!isValidDate(yesterdaySunset)) {
      return null;
    }
    precedingNight = (sunriseTime.getTime() - yesterdaySunset.getTime()) / 1000;
    if (precedingNight <= 0) {
      return null;
    }
  }

  let safeFajr: Date;
  let safeIsha: Date;
  if (!seasonal) {
    const nightPortions = parameters.nightPortions(coordinates);
    safeFajr = dateByAddingSeconds(
      sunriseTime,
      -nightPortions.fajr * precedingNight,
    );
    safeIsha = dateByAddingSeconds(
      sunsetTime,
      nightPortions.isha * followingNight,
    );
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

  let fajrTime = useSeventh
    ? dateByAddingSeconds(sunriseTime, -precedingNight / 7)
    : solarTime.utcDate(solarTime.hourAngle(-parameters.fajrAngle, false));

  if (!hasMinimumGap(fajrTime, sunriseTime) || safeFajr > fajrTime) {
    fajrTime = safeFajr;
  }

  let ishaTime: Date;
  if (parameters.ishaInterval > 0) {
    ishaTime = dateByAddingMinutes(sunsetTime, parameters.ishaInterval);
  } else {
    ishaTime = useSeventh
      ? dateByAddingSeconds(sunsetTime, followingNight / 7)
      : solarTime.utcDate(solarTime.hourAngle(-parameters.ishaAngle, true));

    if (!hasMinimumGap(sunsetTime, ishaTime) || safeIsha < ishaTime) {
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

  const { methodAdjustments: offsets, rounding } = parameters;
  const adjusted = (time: Date, minutes: number) =>
    roundedMinute(applyOffset(time, minutes), rounding);

  return validatedPrayerDay({
    fajr: adjusted(fajrTime, offsets.fajr),
    sunrise: adjusted(sunriseTime, offsets.sunrise),
    dhuhr: adjusted(dhuhrTime, offsets.dhuhr),
    asr: adjusted(asrTime, offsets.asr),
    sunset: roundedMinute(sunsetTime, rounding),
    maghrib: adjusted(maghribTime, offsets.maghrib),
    isha: adjusted(ishaTime, offsets.isha),
  });
}

/** Apply custom offsets to the selected day without rounding a second time. */
export function addCustomOffsets(
  day: PrayerDay,
  offsets: PrayerAdjustments,
): PrayerDay | null {
  return validatedPrayerDay({
    fajr: applyOffset(day.fajr, offsets.fajr),
    sunrise: applyOffset(day.sunrise, offsets.sunrise),
    dhuhr: applyOffset(day.dhuhr, offsets.dhuhr),
    asr: applyOffset(day.asr, offsets.asr),
    sunset: day.sunset,
    maghrib: applyOffset(day.maghrib, offsets.maghrib),
    isha: applyOffset(day.isha, offsets.isha),
  });
}

function applyOffset(time: Date, minutes: number): Date {
  return minutes ? dateByAddingMinutes(time, minutes) : time;
}

const MIN_PRAYER_GAP_MS = 5 * 60 * 1000;

export function hasMinimumGap(a: Date, b: Date): boolean {
  if (!isValidDate(a) || !isValidDate(b)) {
    return false;
  }
  return b.getTime() - a.getTime() >= MIN_PRAYER_GAP_MS;
}

function validatedPrayerDay(day: PrayerDay): PrayerDay | null {
  const isValid =
    hasMinimumGap(day.fajr, day.sunrise) &&
    hasMinimumGap(day.sunrise, day.dhuhr) &&
    hasMinimumGap(day.dhuhr, day.asr) &&
    hasMinimumGap(day.asr, day.maghrib) &&
    hasMinimumGap(day.maghrib, day.isha);

  return isValid ? day : null;
}

/** Relabel a substitute day by whole UTC days, independent of the device time zone. */
export function shiftPrayerDay(day: PrayerDay, days: number): PrayerDay | null {
  if (days === 0) {
    return validatedPrayerDay(day);
  }

  const seconds = days * 86400;
  return validatedPrayerDay({
    fajr: dateByAddingSeconds(day.fajr, seconds),
    sunrise: dateByAddingSeconds(day.sunrise, seconds),
    dhuhr: dateByAddingSeconds(day.dhuhr, seconds),
    asr: dateByAddingSeconds(day.asr, seconds),
    sunset: dateByAddingSeconds(day.sunset, seconds),
    maghrib: dateByAddingSeconds(day.maghrib, seconds),
    isha: dateByAddingSeconds(day.isha, seconds),
  });
}
