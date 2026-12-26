// Parameters controlling Fajr, Isha, Asr, and high-latitude calculation rules

import type { ValueOf } from '../utils/typeUtils.js';
import type CalculationMethod from './calculationMethod.js';
import type Coordinates from './coordinates.js';
import {
  type ElevationFromHorizon,
  normalizeElevationFromHorizon,
} from './elevationFromHorizon.js';
import HighLatitudeRule from './highLatitudeRule.js';
import { Madhab } from './madhab.js';
import { PolarCircleResolution } from './polarCircleResolution.js';
import { createPrayerAdjustments } from './prayerAdjustments.js';
import { Rounding } from './rounding.js';
import { Shafaq } from './shafaq.js';

export default class CalculationParameters {
  // Madhab determines the Asr shadow length - Ref: docs/knowledge/asr.md:12
  madhab: ValueOf<typeof Madhab> = Madhab.Shafi;

  // Bounds Fajr and Isha at high latitudes, defaulting to the recommended rule - Ref: docs/knowledge/fajr.md:21
  highLatitudeRule?: ValueOf<Omit<typeof HighLatitudeRule, 'recommended'>>;

  // Manual adjustments (in minutes) added to each prayer time
  adjustments = createPrayerAdjustments();

  // Adjustments set by a calculation method; do not modify manually
  methodAdjustments = createPrayerAdjustments();

  // Strategy for resolving prayer times inside the Polar Circle - Ref: docs/knowledge/polarCircleResolution.md:9
  polarCircleResolution: ValueOf<typeof PolarCircleResolution> =
    PolarCircleResolution.AqrabBalad;

  // How seconds are rounded when calculating prayer times
  rounding: ValueOf<typeof Rounding> = Rounding.Nearest;

  // Twilight definition used by the MoonsightingCommittee method - Ref: docs/knowledge/isha.md:17
  shafaq: ValueOf<typeof Shafaq> = Shafaq.General;

  // Observer height above the horizon in meters, not sea level; accepts { sunrise, sunset } - Ref: docs/knowledge/solarTime.md:19
  elevationFromHorizon: ElevationFromHorizon = 0;

  constructor(
    // Method name used for special behavior; do not modify manually
    public method: null | keyof typeof CalculationMethod,
    // Sun depression angle in degrees for Fajr - Ref: docs/knowledge/fajr.md:7
    public fajrAngle = 0,
    // Sun depression angle in degrees for Isha - Ref: docs/knowledge/isha.md:13
    public ishaAngle = 0,
    // Minutes after Maghrib for Isha; overrides ishaAngle when positive - Ref: docs/knowledge/isha.md:7
    public ishaInterval = 0,
    // Sun depression angle for Maghrib, used only by the Tehran method
    public maghribAngle = 0,
  ) {
    // Preserve the legacy Other name for null methods
    this.method ??= 'Other';
  }

  // Retain the half-night fallback without coordinates or an explicit rule - Ref: docs/knowledge/fajr.md:21
  nightPortions(coordinates?: Coordinates) {
    let rule = this.highLatitudeRule;
    if (rule == null) {
      if (coordinates) {
        rule = HighLatitudeRule.recommended(coordinates);
      } else {
        rule = HighLatitudeRule.MiddleOfTheNight;
      }
    }

    switch (rule) {
      case HighLatitudeRule.MiddleOfTheNight:
        return { fajr: 1 / 2, isha: 1 / 2 };
      case HighLatitudeRule.SeventhOfTheNight:
        return { fajr: 1 / 7, isha: 1 / 7 };
      case HighLatitudeRule.TwilightAngle:
        return { fajr: this.fajrAngle / 60, isha: this.ishaAngle / 60 };
      default:
        throw new Error(
          `Invalid high latitude rule found when attempting to compute night portions: ${String(this.highLatitudeRule)}`,
        );
    }
  }

  horizonElevations() {
    return normalizeElevationFromHorizon(this.elevationFromHorizon);
  }
}
