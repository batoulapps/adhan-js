# Asr Calculation

Asr begins when the sun's shadow reaches a length determined by the madhab.

## Shadow Length Factors

| Madhab                 | Shadow factor | Name       |
| ---------------------- | ------------- | ---------- |
| Shafi, Maliki, Hanbali | 1             | First Asr  |
| Hanafi                 | 2             | Second Asr |

These factors come from classical fiqh rulings on the afternoon prayer and are encoded in `src/models/madhab.ts` as `shadowLength(madhab)`.

## Hour Angle Derivation

Let `t` be the sun's altitude at transit, `phi` the observer latitude, and `delta` the solar declination. The sun's zenith distance `z` when its shadow equals `s` times the object height is:

```text
z = arctan(1 / s)
h = 90° - z
```

The afternoon hour angle `H` is then:

```text
cos(H) = (sin(h) - sin(phi) * sin(delta)) / (cos(phi) * cos(delta))
Asr = transit + H / 15 hours
```

`SolarTime.afternoon(shadowFactor)` in `src/astronomy/solarTime.ts` implements this equation using the altitude corresponding to the requested shadow length.

## Ordering And Validation

Asr must fall after Dhuhr and before Maghrib with at least five minutes between consecutive times. Custom adjustments can invalidate the whole timetable rather than silently reordering prayers.

## References

- Jean Meeus, _Astronomical Algorithms_, 2nd edition, chapter 15 "Rising, Transit, and Setting"
- Mohammad Shawkat Odeh, _Calculating Prayer Times_, section 5-1
