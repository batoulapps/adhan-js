// Strategies for resolving prayer times near the polar circles

import type SolarTime from '../astronomy/solarTime.js';
import {
  calculatePrayerDay,
  type PrayerDay,
  shiftPrayerDay,
} from '../prayerDay.js';
import type CalculationParameters from './calculationParameters.js';

export const PolarCircleResolution = {
  AqrabBalad: 'AqrabBalad',
  AqrabYaum: 'AqrabYaum',
  Unresolved: 'Unresolved',
} as const;

const LATITUDE_VARIATION_STEP = 0.5;
const MAX_DAYS_SEARCHED = Math.ceil(365 / 2);

// Search for a substitute only after the requested day failed - Ref: docs/knowledge/polarCircleResolution.md:13
/** @internal */
export function resolvePolarCircle(
  solarTime: SolarTime,
  parameters: CalculationParameters,
): PrayerDay | null {
  const resolver = parameters.polarCircleResolution;
  if (resolver === PolarCircleResolution.AqrabYaum) {
    // Prefer the future day on ties - Ref: docs/knowledge/polarCircleResolution.md:21
    for (let days = 1; days <= MAX_DAYS_SEARCHED; days++) {
      for (const offset of [days, -days]) {
        const day = calculatePrayerDay(
          solarTime.addingDays(offset),
          parameters,
        );
        if (day) {
          return shiftPrayerDay(day, -offset);
        }
      }
    }
  } else if (resolver === PolarCircleResolution.AqrabBalad) {
    // Clamp every step to the original hemisphere - Ref: docs/knowledge/polarCircleResolution.md:17
    const { latitude } = solarTime.observer;
    const distance = Math.abs(latitude);
    if (!Number.isFinite(distance) || distance > 90) {
      return null;
    }
    const steps = Math.ceil(distance / LATITUDE_VARIATION_STEP);
    for (let step = 1; step <= steps; step++) {
      const remaining = Math.max(0, distance - step * LATITUDE_VARIATION_STEP);
      const candidate = solarTime.atLatitude(Math.sign(latitude) * remaining);
      const day = calculatePrayerDay(candidate, parameters);
      if (day) {
        return day;
      }
    }
  }
  return null;
}
