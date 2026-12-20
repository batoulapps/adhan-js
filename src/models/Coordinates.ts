export default class Coordinates {
  /**
   * @param latitude Degrees (value must be between -90 and 90).
   * @param longitude Finite degrees, normalized to the range -180 to 180.
   * @param utcOffset The location's UTC offset in hours at noon on the requested
   *   date (between -12 and 14). Supply it near the International Date Line.
   */
  constructor(
    public latitude: number,
    public longitude: number,
    public utcOffset?: number,
  ) {
    this.longitude = normalizeLongitude(longitude);
  }
}

/** @internal Keep the sign at 180° so local mean time distinguishes UTC+12 from UTC−12. */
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
