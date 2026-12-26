// Date arithmetic and rounding helpers

import { Rounding } from '../models/rounding.js';
import type { ValueOf } from './typeUtils.js';

export function dateByAddingMinutes(date: Date, minutes: number) {
  return dateByAddingSeconds(date, minutes * 60);
}

export function dateByAddingSeconds(date: Date, seconds: number) {
  return new Date(date.getTime() + seconds * 1000);
}

const MILLISECONDS_PER_MINUTE = 60 * 1000;

export function roundedMinute(
  date: Date,
  rounding: ValueOf<typeof Rounding> = Rounding.Nearest,
) {
  if (rounding === Rounding.None) {
    return new Date(date.getTime());
  }

  // Like Swift and Kotlin, drop sub-second residue from high-latitude night portions and round whole seconds so exact minutes stay unchanged
  const seconds = Math.floor(date.getTime() / 1000);
  const minutes = seconds / 60;
  const rounded =
    rounding === Rounding.Up ? Math.ceil(minutes) : Math.round(minutes);
  return new Date(rounded * MILLISECONDS_PER_MINUTE);
}

// Whether a year is a leap year with 366 days
export function isLeapYear(year: number) {
  if (year % 4 !== 0) {
    return false;
  }

  if (year % 100 === 0 && year % 400 !== 0) {
    return false;
  }

  return true;
}

// Month is zero-based like Date.getUTCMonth, with January 1 as day 1
export function dayOfYear(year: number, month: number, day: number) {
  const february = isLeapYear(year) ? 29 : 28;
  const daysInMonth = [31, february, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  let total = day;
  for (let i = 0; i < month; i++) {
    total += daysInMonth[i];
  }
  return total;
}

export function isValidDate(date: Date) {
  return date instanceof Date && !isNaN(date.valueOf());
}
