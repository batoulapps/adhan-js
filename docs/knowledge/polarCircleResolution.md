# Polar Circle Resolution

Near the polar circles the sun may not rise or set, so one or more prayer times cannot be computed for a date.

## Strategies

| Strategy   | Behavior                                                                     |
| ---------- | ---------------------------------------------------------------------------- |
| AqrabBalad | Closest latitude at the same longitude with valid times                      |
| AqrabYaum  | Closest date, forward preferred on ties, then relabeled to the requested day |
| Unresolved | Return an invalid `Date` for every field                                     |

`AqrabBalad` is the default. Resolution runs only after the requested day fails validation and is never influenced by user adjustments.

## Latitude Search

`AqrabBalad` steps toward the equator in increments of 0.5° and clamps every candidate to the original hemisphere. Latitude validation rejects non-finite values and magnitudes above 90° before stepping.

## Date Search

`AqrabYaum` searches 1 to 183 days outward from the requested date, trying the future day before the past day at each distance. A valid substitute day is shifted back by whole UTC days so the caller receives the requested calendar date.

## Invalid Results

If no substitute exists, or the strategy is `Unresolved`, every prayer time is an invalid `Date`. Check `prayerTimes.isValid` or `sunnahTimes.isValid` before reading any field.

## References

- `src/models/polarCircleResolution.ts`
- `test/polar_circle_resolution.test.ts`
