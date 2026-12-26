# Astronomical Equations

All solar positions follow Jean Meeus, _Astronomical Algorithms_, 2nd edition, Willmann-Bell, 1998. Line references below preserve the source citations previously kept inline in `src/astronomy/astronomical.ts`.

## Mean Solar Longitude

```text
L0 = 280.4664567 + 36000.76983 * T + 0.0003032 * T^2
```

Meeus page 163. `T` is Julian centuries from J2000.0.

## Mean Lunar Longitude

```text
Lp = 218.3165 + 481267.8813 * T
```

Meeus page 144.

## Ascending Lunar Node Longitude

```text
Omega = 125.04452 - 1934.136261 * T + 0.0020708 * T^2 + T^3 / 450000
```

Meeus page 144.

## Mean Solar Anomaly

```text
M = 357.52911 + 35999.05029 * T - 0.0001537 * T^2
```

Meeus page 163.

## Solar Equation Of The Center

```text
C = (1.914602 - 0.004817 * T - 0.000014 * T^2) * sin(M)
  + (0.019993 - 0.000101 * T) * sin(2M)
  + 0.000289 * sin(3M)
```

Meeus page 164.

## Apparent Solar Longitude

```text
lambda = L0 + C - 0.00569 - 0.00478 * sin(Omega)
```

Meeus page 164.

## Mean Obliquity Of The Ecliptic

```text
eps0 = 23 + (26 + ((21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60)) / 60
```

Meeus page 147.

## Corrected Obliquity

```text
eps = eps0 + 0.00256 * cos(Omega)
```

Meeus page 165.

## Apparent Sidereal Time

```text
Theta = 280.46061837 + 360.98564736629 * (JD - 2451545)
      + 0.000387933 * T^2 - T^3 / 38710000
```

Meeus page 165, expressed in degrees.

## Nutation

```text
dPsi   = (-17.2/3600) sin(Omega) - (1.32/3600) sin(2L0) - (0.23/3600) sin(2Lp) + (0.21/3600) sin(2Omega)
dEps   = (9.2/3600) cos(Omega) + (0.57/3600) cos(2L0) + (0.10/3600) cos(2Lp) - (0.09/3600) cos(2Omega)
```

Meeus page 144.

## Solar Coordinates

Right ascension and declination come from the apparent longitude and corrected obliquity:

```text
alpha = atan2(cos(eps) * sin(lambda), cos(lambda))
delta = asin(sin(eps) * sin(lambda))
```

Meeus page 165.

## Julian Day And Century

```text
JD = Gregorian date components via Meeus page 60
T  = (JD - 2451545) / 36525
```

Meeus pages 60 and 163.

## Rising, Transit, And Setting

- Standard Sun altitude at apparent rising and setting is `-0.8333°` (Meeus chapter 15, page 101).
- Approximate transit uses equations (15.1) and (15.2) on page 102, then corrects with `dm = (h - h0) / (360 cos(delta) cos(phi) sin(H))` on page 103.
- Transit is selected as the one nearest the expected local noon, which keeps the International Date Line day stable.
- Interpolation of equidistant values uses Meeus page 24.
