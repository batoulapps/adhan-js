// Compute Qiyam times from an existing PrayerTimes instance

import type PrayerTimes from './prayerTimes.js';
import {
  dateByAddingSeconds,
  isValidDate,
  roundedMinute,
} from './utils/dateUtils.js';

// Compute Qiyam times from tomorrow's prayer times; check isValid even when today's were valid
export default class SunnahTimes {
  middleOfTheNight: Date;
  lastThirdOfTheNight: Date;

  constructor(prayerTimes: PrayerTimes) {
    const tomorrow = prayerTimes.nextPrayerDay();
    if (!tomorrow) {
      this.middleOfTheNight = new Date(NaN);
      this.lastThirdOfTheNight = new Date(NaN);
      return;
    }
    const { rounding } = prayerTimes.calculationParameters;
    const nightDuration =
      (tomorrow.fajr.getTime() - prayerTimes.maghrib.getTime()) / 1000;

    this.middleOfTheNight = roundedMinute(
      dateByAddingSeconds(prayerTimes.maghrib, nightDuration / 2),
      rounding,
    );
    this.lastThirdOfTheNight = roundedMinute(
      dateByAddingSeconds(prayerTimes.maghrib, nightDuration * (2 / 3)),
      rounding,
    );
  }

  // Whether both Sunnah times could be computed; tomorrow's prayer times must also be resolvable
  get isValid() {
    return (
      isValidDate(this.middleOfTheNight) &&
      isValidDate(this.lastThirdOfTheNight)
    );
  }
}
