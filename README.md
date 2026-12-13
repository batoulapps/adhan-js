# Adhan JS

[![badge-version][]][npm]

Adhan JS is a well tested and well documented library for calculating Islamic prayer times in JavaScript using Node or a web browser.

All astronomical calculations are high precision equations directly from the book _“Astronomical Algorithms” by Jean Meeus_. This book is recommended by the Astronomical Applications Department of the U.S. Naval Observatory and the Earth System Research Laboratory of the National Oceanic and Atmospheric Administration.

Implementations of Adhan in other languages can be found in the parent repo [Adhan](https://github.com/batoulapps/Adhan).

## Features

- 📦 **Dual Package Support:** Native distribution for both modern ES Modules (`import`) and legacy CommonJS (`require`).
- 🚀 **Environment Agnostic:** Runs flawlessly across Node.js, modern browsers, Bun, Deno, and frameworks like Next.js or Vite.
- ⛑️ **Type Safe:** Ships with native TypeScript declarations included out of the box.
- 🎯 **High Precision:** Implements strict, rigorous astronomical algorithms for pinpoint accuracy.

---

## Installation

Adhan was designed to work seamlessly in both browser and server environments.

### Browser

We provide both ESM and UMD bundles for native use in the browser via CDN.

#### ES Modules

```html
<script type="module">
  import {
    Coordinates,
    CalculationMethod,
    PrayerTimes,
  } from 'https://unpkg.com/adhan/lib/bundles/adhan.esm.js';

  const coordinates = new Coordinates(35.789751, -78.691249);
  const params = CalculationMethod.NorthAmerica();
  const prayerTimes = new PrayerTimes(coordinates, new Date(), params);

  console.log(prayerTimes.fajr);
</script>
```

#### UMD global

```html
<script src="https://unpkg.com/adhan/lib/bundles/adhan.umd.min.js"></script>
<script>
  const coordinates = new adhan.Coordinates(35.789751, -78.691249);
  const params = adhan.CalculationMethod.NorthAmerica();
  const prayerTimes = new adhan.PrayerTimes(coordinates, new Date(), params);
</script>
```

### Node

Install the package via your preferred package manager.

```
npm install adhan
```

#### ES Modules

```js
import { Coordinates, CalculationMethod, PrayerTimes } from 'adhan';

const coordinates = new Coordinates(35.789751, -78.691249);
const params = CalculationMethod.MoonsightingCommittee();
const prayerTimes = new PrayerTimes(coordinates, new Date(), params);

console.log(prayerTimes.fajr);
```

#### CommonJS

```js
const adhan = require('adhan');

const coordinates = new adhan.Coordinates(35.789751, -78.691249);
const params = adhan.CalculationMethod.MoonsightingCommittee();
const prayerTimes = new adhan.PrayerTimes(coordinates, new Date(), params);

console.log(prayerTimes.fajr);
```

## Usage

To get prayer times initialize a new `PrayerTimes` object passing in coordinates,
date, and calculation parameters.

```js
const prayerTimes = new PrayerTimes(coordinates, date, params);

if (prayerTimes.isValid) {
  // prayerTimes.fajr, .sunrise, .dhuhr, .asr, .maghrib, .isha are valid
}
```

### Initialization parameters

#### Coordinates

Create a `Coordinates` object with the latitude and longitude for the location
you want prayer times for.

```js
const coordinates = new Coordinates(35.78056, -78.6389);
```

You can also pass in the location's UTC offset in hours. Without it,
certain places near the international date line (South Pacific Islands)
may get either the previous or next day's times instead.

```js
const coordinates = new Coordinates(-21.1368, -175.2011, 13); // Nuku'alofa
```

The latitude must be within ±90°, both values must be finite numbers, and the
offset, if given, must be between -12 and +14. If they aren't, or if the date is
invalid, every prayer time field is set to an invalid `Date` (see
[Polar circle locations](#polar-circle-locations) for how to check
`prayerTimes.isValid`).

#### Date

The date parameter passed in should be an instance of the JavaScript `Date` object. The year, month, and day values need to be populated. All other values will be ignored. The year, month and day values should be for the date that you want prayer times for. These date values are expected to be for the Gregorian calendar.

```js
const date = new Date(); // current date
```

Or, for a specific date:

```js
const date = new Date(2026, 0, 1); // specific date
```

#### Calculation parameters

The rest of the needed information is contained within the `CalculationParameters` object.

[Calculation Parameters & Methods Guide](METHODS.md)

If the location is above its horizon, such as a hill or tower overlooking the
sea, see [Elevation](ELEVATION.md) for adjusting sunrise and sunset.

### Prayer Times

The `PrayerTimes` object outputs raw JavaScript `Date` instances initialized to absolute UTC values.

Never assume the user's local device timezone matches the calculation coordinates. Always format prayer times with a specific Time Zone Identifier (e.g., `Europe/London` or `America/New_York`) to ensure the times display correctly and match with local daylight savings time (DST) adjustments.

We highly recommend utilizing the modern, native Temporal API (with a fallback polyfill if your target environment requires it):

```js
Temporal.Instant.fromEpochMilliseconds(prayerTimes.fajr)
  .toZonedDateTimeISO('America/New_York')
  .toLocaleString('en-US', { hour: 'numeric', minute: '2-digit' });
```

#### Polar circle locations

Near the polar circles (latitudes beyond ±66.56°) the sun may not rise or
set, or may not reach the angle required for a given prayer, on certain days
of the year. By default, the `polarCircleResolution` calculation parameter is
set to `AqrabBalad`, which automatically substitutes the closest latitude
(at the same longitude) for which prayer times can be computed, so this is
handled for you in almost every case.

It's still possible, though rare, for a substitute to not be found (or if
you've set `polarCircleResolution` to `Unresolved` yourself), in which case
`PrayerTimes` cannot compute that day's times and every prayer time field is
set to an invalid `Date`. Check `prayerTimes.isValid` before using the times:

```js
const prayerTimes = new PrayerTimes(coordinates, date, params);

if (prayerTimes.isValid) {
  // prayerTimes.fajr, .sunrise, .dhuhr, .asr, .maghrib, .isha are valid
} else {
  // Prayer times could not be determined for this date/location.
}
```

See [`polarCircleResolution`](METHODS.md) for the other available
resolution strategies.

### Convenience Utilities

The `PrayerTimes` object has functions for getting the current prayer and the next prayer. You can also get the time for a specified prayer, making it easier to dynamically show countdowns until the next prayer.

```js
var prayerTimes = new PrayerTimes(coordinates, date, params);

var current = prayerTimes.currentPrayer();
var next = prayerTimes.nextPrayer();
var nextPrayerTime = prayerTimes.timeForPrayer(next);
```

### Sunnah Times

The Adhan library can also calulate Sunnah times. Given an instance of `PrayerTimes`, you can get a `SunnahTimes` object with the times for Qiyam.

```js
var sunnahTimes = new SunnahTimes(prayerTimes);

var middleOfTheNight = Temporal.Instant.fromEpochMilliseconds(
  sunnahTimes.middleOfTheNight,
)
  .toZonedDateTimeISO('America/New_York')
  .toLocaleString('en-US', { hour: 'numeric', minute: '2-digit' });

var lastThirdOfTheNight = Temporal.Instant.fromEpochMilliseconds(
  sunnahTimes.lastThirdOfTheNight,
)
  .toZonedDateTimeISO('America/New_York')
  .toLocaleString('en-US', { hour: 'numeric', minute: '2-digit' });
```

`SunnahTimes` internally computes a second `PrayerTimes` for the following
day (using the same coordinates and calculation parameters) to determine the
length of the night. That computation can fail independently of the
`PrayerTimes` you passed in - near the polar circle, today's times may be
valid while tomorrow's aren't (or vice versa) - so check `sunnahTimes.isValid`
before using these times, even if `prayerTimes.isValid` was already `true`:

```js
const sunnahTimes = new SunnahTimes(prayerTimes);

if (sunnahTimes.isValid) {
  // sunnahTimes.middleOfTheNight, .lastThirdOfTheNight are valid
}
```

### Qibla Direction

Get the direction, in degrees from North, of the Qibla from a given set of coordinates.

```js
var coordinates = new Coordinates(35.78056, -78.6389);
var qiblaDirection = Qibla(coordinates);
```

### Full Example

See `example.html` for a full browser based example.

## Apps using Adhan

A few shipped apps are built on Adhan JS. If yours is too, a one-line entry here is welcome.

- [Simple Prayer](https://github.com/majani-plus/simple-prayer-app) — a free, no-ads prayer times, qibla and prayer log app for iOS, Android, Wear OS, Apple Watch and the web. Open source (MIT), built on Adhan JS via Expo / React Native.

## Migration

Migrating from version 3.x? Read the [migration guide](MIGRATION.md)

## Contributing

Adhan is made publicly available to provide a well tested and well documented library for Islamic prayer times to all developers. We accept feature contributions provided that they are properly documented and include the appropriate unit tests. We are also looking for contributions in the form of unit tests of of prayer times for different locations, we do ask that the source of the comparison values be properly documented.

**Note:** Commit messages should follow the [commit message convention](./.github/COMMIT_CONVENTIONS.md) so that changelogs can be automatically generated. Commit messages will be automatically validated upon commit. **If you are not familiar with the commit message convention, you should use `npm run commit` instead of `git commit`**, which provides an interactive CLI for generating proper commit messages.

## License

Adhan is available under the MIT license. See the LICENSE file for more info.

[badge-version]: https://img.shields.io/npm/v/adhan.svg
[npm]: https://www.npmjs.org/package/adhan
