// Rules for bounding Fajr and Isha at high latitudes

import type Coordinates from './coordinates.js';

const HighLatitudeRule = {
  MiddleOfTheNight: 'middleofthenight',
  SeventhOfTheNight: 'seventhofthenight',
  TwilightAngle: 'twilightangle',

  // Recommends the 1/7 night rule beyond 48° and half-night within it - Ref: docs/knowledge/fajr.md:23
  recommended(coordinates: Coordinates) {
    if (Math.abs(coordinates.latitude) > 48) {
      return HighLatitudeRule.SeventhOfTheNight;
    } else {
      return HighLatitudeRule.MiddleOfTheNight;
    }
  },
} as const;

export default HighLatitudeRule;
