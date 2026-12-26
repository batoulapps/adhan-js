// Browser example rendering prayer times with Bun HTML TypeScript imports

import {
  CalculationMethod,
  Coordinates,
  PrayerTimes,
  Qibla,
  SunnahTimes,
} from '../src/adhan.js';

interface ZonedDateTime {
  year: number;
  month: number;
  day: number;
  offsetNanoseconds: number;
  toLocaleString(locale: string, options: Intl.DateTimeFormatOptions): string;
}

interface TemporalApi {
  Now: {
    zonedDateTimeISO(timeZone: string): {
      withPlainTime(time: string): ZonedDateTime;
    };
  };
  Instant: {
    fromEpochMilliseconds(ms: number): {
      toZonedDateTimeISO(timeZone: string): ZonedDateTime;
    };
  };
}

// Fail fast when the runtime has no Temporal implementation
function requireTemporal(): TemporalApi {
  const value = (globalThis as { Temporal?: TemporalApi }).Temporal;
  if (!value) {
    throw new Error('Temporal is required');
  }
  return value;
}

const temporal = requireTemporal();

// Look up an element explicitly so missing markup fails loudly
function element(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (!found) {
    throw new Error(`Missing element: ${id}`);
  }
  return found;
}

const timeZone = 'America/New_York';

// Use the offset at noon, including on days when the clocks change
const noon = temporal.Now.zonedDateTimeISO(timeZone).withPlainTime('12:00');
const utcOffset = noon.offsetNanoseconds / 3_600_000_000_000;
const coordinates = new Coordinates(35.7897507, -78.6912485, utcOffset);
const params = CalculationMethod.NorthAmerica();

// Use today's date in New York, which may not be the device's date
const prayerTimes = new PrayerTimes(
  coordinates,
  new Date(noon.year, noon.month - 1, noon.day),
  params,
);

function format(jsDate: Date | null): string {
  if (!jsDate) {
    return '--:--';
  }
  return temporal.Instant.fromEpochMilliseconds(jsDate.getTime())
    .toZonedDateTimeISO(timeZone)
    .toLocaleString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
}

// Display the observer date and Qibla direction
const dateString = noon.toLocaleString('en-US', { dateStyle: 'full' });
element('meta-display').innerHTML =
  `${dateString}<br>Qibla: ${Qibla(coordinates).toFixed(2)}°`;

// Near the polar circles, prayer times may not be computable for a given date
if (prayerTimes.isValid) {
  const sunnahTimes = new SunnahTimes(prayerTimes);
  element('fajr').textContent = format(prayerTimes.fajr);
  element('sunrise').textContent = format(prayerTimes.sunrise);
  element('dhuhr').textContent = format(prayerTimes.dhuhr);
  element('asr').textContent = format(prayerTimes.asr);
  element('maghrib').textContent = format(prayerTimes.maghrib);
  element('isha').textContent = format(prayerTimes.isha);

  // Tomorrow's Fajr can be unavailable even when today is valid
  element('midnight').textContent = sunnahTimes.isValid
    ? format(sunnahTimes.middleOfTheNight)
    : '--:--';
  element('last-third').textContent = sunnahTimes.isValid
    ? format(sunnahTimes.lastThirdOfTheNight)
    : '--:--';

  // timeForPrayer returns null once no prayer remains today
  const current = prayerTimes.currentPrayer();
  const next = prayerTimes.nextPrayer();
  element('current-prayer').textContent = current;
  element('next-prayer').textContent =
    `${next} @ ${format(prayerTimes.timeForPrayer(next))}`;
} else {
  element('timetable').innerHTML =
    '<p>Prayer times are not available for this location and date.</p>';
}
