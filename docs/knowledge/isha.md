# Isha Calculation

Isha is the night prayer, defined either by minutes after Maghrib or by a solar depression angle.

## Fixed Interval

When `ishaInterval > 0`, Isha is `maghrib + ishaInterval` minutes. UmmAlQura uses 90 minutes and Qatar uses 90 minutes. With an interval, neither the Isha angle nor high latitude night portions apply to Isha.

During Ramadan, UmmAlQura users typically add a +30 minute custom adjustment to Isha.

## Angle Based Isha

All other methods use `SolarTime.hourAngle(-ishaAngle, true)` to find the evening time when the sun reaches the configured depression angle. High latitude safeguards clamp Isha to the earlier of the angle based time and the safe bound from `nightPortions`.

## Shafaq

`Shafaq` applies only to the Moonsighting Committee method and selects the twilight definition used by `seasonAdjustedEveningTwilight`:

| Value   | Meaning                        | Typical effect                          |
| ------- | ------------------------------ | --------------------------------------- |
| General | Combination of Ahmer and Abyad | Default, reasonable at higher latitudes |
| Ahmer   | Red twilight                   | Earlier Isha, Shafi, Maliki, Hanbali    |
| Abyad   | White twilight                 | Later Isha, Hanafi                      |

## Moonsighting Committee Seasonal Rule

At latitudes at or above 55° north or south, the method approximates Isha with `sunset + night / 7`, where `night` is sunset to the next sunrise. Below 55°, seasonal tables based on latitude and day of year apply.

## Minimum Gap

Isha must follow Maghrib by at least five minutes. If it does not, the seasonal or night portion bound replaces it.

## References

- Khalid Shaukat, Moonsighting Committee Worldwide seasonal twilight tables
- Mohammad Shawkat Odeh, _Calculating Prayer Times_, sections 5-1 and 7-4
