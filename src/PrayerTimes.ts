import Prayer from './models/Prayer.js';
import type CalculationParameters from './models/CalculationParameters.js';
import Coordinates from './models/Coordinates.js';
import { isValidDate } from './utils/DateUtils.js';
import { resolvePolarCircle } from './models/PolarCircleResolution.js';
import { addCustomOffsets, calculatePrayerDay } from './PrayerDay.js';
import SolarTime from './astronomy/SolarTime.js';
import { ValueOf } from './utils/TypeUtils.js';

/**
 * Computes prayer times for a given location, date, and set of calculation
 * parameters.
 *
 * Times are calculated once. The parameters are retained by reference, so
 * later changes can affect a new `SunnahTimes` instance without changing
 * the times already calculated here.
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
 * or an invalid `date`. Custom adjustments that leave less than five minutes
 * between consecutive times (including sunrise) also invalidate the entire
 * timetable without triggering polar resolution.
 */
export default class PrayerTimes {
  // Keep the requested solar day even when today's times use a polar substitute.
  readonly #solarTime: SolarTime | null;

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
    this.#solarTime = validatedSolarTime(
      coordinates,
      date,
      calculationParameters,
    );
    if (!this.#solarTime) {
      return;
    }

    const day = resolvePrayerDay(this.#solarTime, calculationParameters);
    if (!day) {
      return;
    }

    this.fajr = day.fajr;
    this.sunrise = day.sunrise;
    this.dhuhr = day.dhuhr;
    this.asr = day.asr;
    this.sunset = day.sunset;
    this.maghrib = day.maghrib;
    this.isha = day.isha;
  }

  /**
   * Whether all prayer times could be computed with the requested adjustments.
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

  /** @internal Resolve tomorrow independently of today's polar substitute. */
  nextPrayerDay() {
    if (!this.isValid || !this.#solarTime) {
      return null;
    }
    return resolvePrayerDay(
      this.#solarTime.nextDay(),
      this.calculationParameters,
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
    if (!this.isValid || !isValidDate(date)) {
      return Prayer.None;
    }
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
  const day =
    calculatePrayerDay(solarTime, parameters) ??
    resolvePolarCircle(solarTime, parameters);

  // Custom offsets must never influence the choice of latitude or date.
  return day ? addCustomOffsets(day, parameters.adjustments) : null;
}
