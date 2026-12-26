// Calculate and query prayer times for a location, date, and parameters

import SolarTime from './astronomy/solarTime.js';
import type CalculationParameters from './models/calculationParameters.js';
import type Coordinates from './models/coordinates.js';
import { resolvePolarCircle } from './models/polarCircleResolution.js';
import Prayer from './models/prayer.js';
import { addCustomOffsets, calculatePrayerDay } from './prayerDay.js';
import { isValidDate } from './utils/dateUtils.js';
import type { ValueOf } from './utils/typeUtils.js';

// Compute times once; parameters stay referenced so later edits affect new SunnahTimes instances only
export default class PrayerTimes {
  // Keep the requested solar day even when today's times use a polar substitute
  readonly #solarTime: SolarTime | null;

  // Unresolvable polar circles or invalid input set every field to an invalid Date; check isValid (Ref: docs/knowledge/polarCircleResolution.md:25)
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

  // Whether all prayer times could be computed with the requested adjustments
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

  // Resolve tomorrow independently of today's polar substitute
  /** @internal */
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
    } else if (date < this.fajr) {
      return Prayer.Fajr;
    } else {
      return Prayer.None;
    }
  }
}

// Reject non-finite or out-of-range coordinates, offsets outside -12 to +14, and invalid dates (Ref: docs/knowledge/solarTime.md:9)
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

// Polar resolution runs only after candidate times fail; gaps under 5 min invalidate all times without polar resolution (Ref: docs/knowledge/polarCircleResolution.md:13)
function resolvePrayerDay(
  solarTime: SolarTime,
  parameters: CalculationParameters,
) {
  const day =
    calculatePrayerDay(solarTime, parameters) ??
    resolvePolarCircle(solarTime, parameters);

  // Custom offsets must never influence the choice of latitude or date
  return day ? addCustomOffsets(day, parameters.adjustments) : null;
}
