import {
  dateByAddingSeconds,
  isValidDate,
  roundedMinute,
} from './DateUtils.js';
import type PrayerTimes from './PrayerTimes.js';
import { nextPrayerDay } from './PrayerTimes.js';

/**
 * Computes Qiyam times from an existing `PrayerTimes` instance.
 *
 * The following solar day's prayer times are resolved independently.
 * Check `isValid` even if today's prayer times were valid.
 */
export default class SunnahTimes {
  middleOfTheNight: Date;
  lastThirdOfTheNight: Date;

  constructor(prayerTimes: PrayerTimes) {
    const next = nextPrayerDay(prayerTimes);
    if (!next) {
      this.middleOfTheNight = new Date(NaN);
      this.lastThirdOfTheNight = new Date(NaN);
      return;
    }
    const { day: tomorrow, rounding } = next;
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

  /**
   * Whether both Sunnah times could be computed. This can be false even
   * when the `PrayerTimes` passed into the constructor was valid, since
   * this also depends on the following day's prayer times being resolvable.
   */
  get isValid() {
    return (
      isValidDate(this.middleOfTheNight) &&
      isValidDate(this.lastThirdOfTheNight)
    );
  }
}
