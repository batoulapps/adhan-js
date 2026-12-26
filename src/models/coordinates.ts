// Geographic coordinates with longitude normalization

export default class Coordinates {
  // Latitude in degrees, between -90 and 90
  constructor(
    public latitude: number,
    // Longitude in finite degrees, normalized to -180 to 180
    public longitude: number,
    // UTC offset in hours at local noon on the requested date, between -12 and 14
    public utcOffset?: number,
  ) {
    this.longitude = normalizeLongitude(longitude);
  }
}

// Keep the sign at 180° so local mean time distinguishes UTC+12 from UTC−12 - Ref: docs/knowledge/solarTime.md:11
/** @internal */
export function normalizeLongitude(longitude: number) {
  if (!Number.isFinite(longitude)) {
    return longitude;
  }
  const remainder = longitude % 360;
  if (remainder > 180) {
    return remainder - 360;
  }
  if (remainder < -180) {
    return remainder + 360;
  }
  return remainder === 0 ? 0 : remainder;
}
