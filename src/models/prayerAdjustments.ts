// Per-method and per-caller minute offsets added to prayer times

// Each calculation method and caller gets its own set of offsets in minutes
export function createPrayerAdjustments() {
  return {
    fajr: 0,
    sunrise: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
  };
}

export type PrayerAdjustments = ReturnType<typeof createPrayerAdjustments>;
