import Prayer from './Prayer.js';
import CalculationParameters, {
  snapshotParameters,
} from './CalculationParameters.js';
import Coordinates from './Coordinates.js';
import { isValidDate } from './DateUtils.js';
import {
  PolarCircleResolution,
  resolvePolarCircle,
} from './PolarCircleResolution.js';
import { calculatePrayerDay } from './PrayerDay.js';
import SolarTime from './SolarTime.js';
import { ValueOf } from './TypeUtils.js';

// A WeakMap keeps the saved inputs out of public fields and JSON.
const savedInputs = new WeakMap<
  PrayerTimes,
  { solarTime: SolarTime; parameters: CalculationParameters }
>();

/**
 * Computes prayer times for a given location, date, and set of calculation
 * parameters.
 *
 * Near the polar circles the sun may not rise or set, or may not reach the
 * angle required for a given prayer, on certain days of the year. By default
 * `calculationParameters.polarCircleResolution` is `AqrabBalad`, which
 * automatically substitutes the closest usable latitude in these cases. If a
 * substitute can't be found (or `polarCircleResolution` is `Unresolved`),
 * every prayer time field below is set to an invalid `Date` (i.e.
 * `isNaN(date.getTime())`) rather than a subset of them, so check `isValid`
 * (or an individual field) before using the times.
 *
 * The same happens when the input is invalid: a latitude outside ±90°, a
 * non-finite latitude or longitude, a `utcOffset` outside -12 to +14,
 * or an invalid `date`.
 */
export default class PrayerTimes {
  // Every field starts as an invalid Date and is only set once all prayer
  // times have been computed, so callers can't accidentally use a subset of
  // the times.
  fajr = new Date(NaN);
  sunrise = new Date(NaN);
  dhuhr = new Date(NaN);
  asr = new Date(NaN);
  sunset = new Date(NaN);
  maghrib = new Date(NaN);
  isha = new Date(NaN);

  constructor(
    public coordinates: Coordinates,
    public date: Date,
    public calculationParameters: CalculationParameters,
  ) {
    const solarTime = validatedSolarTime(
      coordinates,
      date,
      calculationParameters,
    );
    if (!solarTime) {
      return;
    }

    const parameters = snapshotParameters(calculationParameters);
    const day = resolvePrayerDay(solarTime, parameters);
    if (!day) {
      return;
    }

    // Save the requested solar day and a snapshot of the parameters so
    // SunnahTimes can calculate tomorrow's Fajr even if the caller changes
    // the inputs or today's times came from a polar substitute.
    savedInputs.set(this, { solarTime, parameters });

    this.fajr = day.fajr;
    this.sunrise = day.sunrise;
    this.dhuhr = day.dhuhr;
    this.asr = day.asr;
    this.sunset = day.sunset;
    this.maghrib = day.maghrib;
    this.isha = day.isha;
  }

  /**
   * Whether all prayer times could be computed. This is false when the
   * coordinates or date are invalid, or when the location and date fall
   * inside a polar circle where the sun's position doesn't reach the angle
   * required for one or more prayers (see the class doc comment above).
   */
  get isValid() {
    return (
      isValidDate(this.fajr) &&
      isValidDate(this.sunrise) &&
      isValidDate(this.dhuhr) &&
      isValidDate(this.asr) &&
      isValidDate(this.sunset) &&
      isValidDate(this.maghrib) &&
      isValidDate(this.isha)
    );
  }

  timeForPrayer(prayer: ValueOf<typeof Prayer>) {
    if (prayer === Prayer.Fajr) {
      return this.fajr;
    } else if (prayer === Prayer.Sunrise) {
      return this.sunrise;
    } else if (prayer === Prayer.Dhuhr) {
      return this.dhuhr;
    } else if (prayer === Prayer.Asr) {
      return this.asr;
    } else if (prayer === Prayer.Maghrib) {
      return this.maghrib;
    } else if (prayer === Prayer.Isha) {
      return this.isha;
    } else {
      return null;
    }
  }

  currentPrayer(date = new Date()) {
    if (date >= this.isha) {
      return Prayer.Isha;
    } else if (date >= this.maghrib) {
      return Prayer.Maghrib;
    } else if (date >= this.asr) {
      return Prayer.Asr;
    } else if (date >= this.dhuhr) {
      return Prayer.Dhuhr;
    } else if (date >= this.sunrise) {
      return Prayer.Sunrise;
    } else if (date >= this.fajr) {
      return Prayer.Fajr;
    } else {
      return Prayer.None;
    }
  }

  nextPrayer(date = new Date()) {
    if (date >= this.isha) {
      return Prayer.None;
    } else if (date >= this.maghrib) {
      return Prayer.Isha;
    } else if (date >= this.asr) {
      return Prayer.Maghrib;
    } else if (date >= this.dhuhr) {
      return Prayer.Asr;
    } else if (date >= this.sunrise) {
      return Prayer.Dhuhr;
    } else if (date >= this.fajr) {
      return Prayer.Sunrise;
    } else {
      return Prayer.Fajr;
    }
  }
}

function validatedSolarTime(
  coordinates: Coordinates,
  date: Date,
  parameters: CalculationParameters,
): SolarTime | null {
  const { latitude, longitude, utcOffset } = coordinates;
  if (
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) ||
    (utcOffset != null &&
      (!Number.isFinite(utcOffset) || utcOffset < -12 || utcOffset > 14)) ||
    !isValidDate(date)
  ) {
    return null;
  }

  const { sunrise, sunset } = parameters.horizonElevations();
  return SolarTime.forDate(date, coordinates, sunrise, sunset);
}

function resolvePrayerDay(
  solarTime: SolarTime,
  parameters: CalculationParameters,
) {
  const day = calculatePrayerDay(solarTime, parameters);
  if (
    day ||
    parameters.polarCircleResolution === PolarCircleResolution.Unresolved
  ) {
    return day;
  }
  return resolvePolarCircle(solarTime, parameters);
}

/** @internal Resolve tomorrow independently of today's polar substitute. */
export function nextPrayerDay(times: PrayerTimes) {
  if (!times.isValid) {
    return null;
  }

  // Another build (e.g. CommonJS alongside ESM) has its own WeakMap.
  const saved = savedInputs.get(times);
  const solarTime =
    saved?.solarTime ??
    validatedSolarTime(
      times.coordinates,
      times.date,
      times.calculationParameters,
    );
  if (!solarTime) {
    return null;
  }
  const parameters =
    saved?.parameters ?? snapshotParameters(times.calculationParameters);
  const day = resolvePrayerDay(solarTime.nextDay(), parameters);
  return day && { day, rounding: parameters.rounding };
}
