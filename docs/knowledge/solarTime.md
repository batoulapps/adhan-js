# Solar Time And Horizon

How the library maps a Gregorian date and coordinates to a solar day.

## Solar Day Selection

`SolarTime.forDate` builds the solar day whose local transit is closest to local noon on the requested date. Longitude sets local mean time when no UTC offset is given.

Near the International Date Line, pass the location's UTC offset at local noon on the requested date so transit selection matches the civil day. Offsets must be between -12 and +14 hours.

`Coordinates` wraps any finite longitude into -180° to +180°. At ±180° without an offset, the sign distinguishes UTC+12 from UTC-12 to keep local mean time unambiguous.

## Standard Sunrise Altitude

Sunrise and sunset use `-0.8333°`, accounting for refraction of about 0°34' and the Sun's apparent radius of about 0°16' (Meeus chapter 15, page 101).

## Elevation From Horizon

An observer above their horizon sees farther around the Earth, lowering the sunrise and sunset altitude by `0.035333° * sqrt(h)` meters. Meeus does not cover the dip of the horizon (page 96); the correction follows Mohammad Shawkat Odeh's equation (8).

Fajr, Dhuhr, Asr, Isha, and angle based Maghrib are deliberately not adjusted. See [elevation.md](../elevation.md) for the full derivation, worked example, and references.

## Local Date And Solar Time

Seasonal twilight tables depend on the observer's local calendar date, not the host device time zone. `SolarTime.localDate` keeps that date stable across `TZ` changes.

## References

- [astronomy.md](astronomy.md)
- [../elevation.md](../elevation.md)
