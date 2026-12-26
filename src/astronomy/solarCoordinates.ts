// Compute the Sun's declination, right ascension, and apparent sidereal time

import {
  degreesToRadians,
  radiansToDegrees,
  unwindAngle,
} from '../utils/mathUtils.js';
import Astronomical from './astronomical.js';

export default class SolarCoordinates {
  declination: number;
  rightAscension: number;
  apparentSiderealTime: number;

  constructor(julianDay: number) {
    const T = Astronomical.julianCentury(julianDay);
    const L0 = Astronomical.meanSolarLongitude(T);
    const Lp = Astronomical.meanLunarLongitude(T);
    const Omega = Astronomical.ascendingLunarNodeLongitude(T);
    const Lambda = degreesToRadians(Astronomical.apparentSolarLongitude(T, L0));
    const Theta0 = Astronomical.meanSiderealTime(T);
    const dPsi = Astronomical.nutationInLongitude(T, L0, Lp, Omega);
    const dEpsilon = Astronomical.nutationInObliquity(T, L0, Lp, Omega);
    const Epsilon0 = Astronomical.meanObliquityOfTheEcliptic(T);
    const EpsilonApparent = degreesToRadians(
      Astronomical.apparentObliquityOfTheEcliptic(T, Epsilon0),
    );

    // Declination of the Sun in degrees, angle between its rays and Earth's equator, Ref: docs/knowledge/astronomy.md:91
    this.declination = radiansToDegrees(
      Math.asin(Math.sin(EpsilonApparent) * Math.sin(Lambda)),
    );

    // Right ascension of the Sun in degrees from the vernal equinox along the celestial equator, Meeus page 165
    this.rightAscension = unwindAngle(
      radiansToDegrees(
        Math.atan2(
          Math.cos(EpsilonApparent) * Math.sin(Lambda),
          Math.cos(Lambda),
        ),
      ),
    );

    // Apparent sidereal time in degrees, the hour angle of the vernal equinox, Meeus page 88
    this.apparentSiderealTime =
      Theta0 +
      (dPsi * 3600 * Math.cos(degreesToRadians(Epsilon0 + dEpsilon))) / 3600;
  }
}
