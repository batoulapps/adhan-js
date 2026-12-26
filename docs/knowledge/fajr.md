# Fajr Calculation

Fajr is the dawn prayer, defined by a solar depression angle or a fraction of the night.

## Angle Based Fajr

Most calculation methods specify a Fajr angle in degrees below the horizon, typically between 15° and 20°. `SolarTime.hourAngle(-fajrAngle, false)` finds the morning time when the sun reaches that altitude.

| Method                                                                   | Fajr angle |
| ------------------------------------------------------------------------ | ---------- |
| NorthAmerica (ISNA)                                                      | 15°        |
| MuslimWorldLeague, Karachi, MoonsightingCommittee, Kuwait, Qatar, Turkey | 18°        |
| Egyptian                                                                 | 19.5°      |
| UmmAlQura                                                                | 18.5°      |
| Dubai                                                                    | 18.2°      |
| Tehran                                                                   | 17.7°      |
| Singapore                                                                | 20°        |

## High Latitude Safeguards

At high latitudes the sun may never reach the requested depression angle. `CalculationParameters.nightPortions(coordinates)` returns a safe bound derived from `highLatitudeRule`. Fajr is clamped to the later of the angle based time and the safe bound.

The default rule recommended by `HighLatitudeRule.recommended` is `MiddleOfTheNight` within ±48° and `SeventhOfTheNight` beyond it.

## Moonsighting Committee Seasonal Rule

The Moonsighting Committee method uses `seasonAdjustedMorningTwilight` instead of night portions. At latitudes at or above 55° north or south it approximates dawn with `sunrise - night / 7`, where `night` is sunset to the next sunrise.

## Minimum Gap

Fajr must precede sunrise by at least five minutes. If the computed time violates this gap, the safe bound replaces it and the whole day is revalidated.

## References

- Khalid Shaukat, Moonsighting Committee Worldwide prayer time tables
- Mohammad Shawkat Odeh, _Calculating Prayer Times_, sections 5-1 and 7-4
