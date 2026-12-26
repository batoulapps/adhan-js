// Elevation above the horizon in meters, which may differ to the east and west

// Observer height above the horizon, lowering sunrise and sunset dip - Ref: docs/knowledge/solarTime.md:19
export type ElevationFromHorizon = number | { sunrise: number; sunset: number };

export function normalizeElevationFromHorizon(value: ElevationFromHorizon) {
  const { sunrise, sunset } =
    typeof value === 'number' ? { sunrise: value, sunset: value } : value;

  if (!Number.isFinite(sunrise) || !Number.isFinite(sunset)) {
    throw new Error(
      `Invalid elevationFromHorizon: ${JSON.stringify(value)}. Expected a finite number of meters.`,
    );
  }

  // A horizon above the observer, as in a valley, is treated as level
  return { sunrise: Math.max(0, sunrise), sunset: Math.max(0, sunset) };
}
