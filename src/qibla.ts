// Compute the Qibla direction toward the Kaaba from observer coordinates

import Coordinates, { normalizeLongitude } from './models/coordinates.js';
import {
  degreesToRadians,
  radiansToDegrees,
  unwindAngle,
} from './utils/mathUtils.js';

export default function qibla(coordinates: Coordinates) {
  const makkah = new Coordinates(21.4225241, 39.8261818);

  // Equation from "Spherical Trigonometry For the use of colleges and schools" page 50
  const longitudeDifference =
    degreesToRadians(makkah.longitude) -
    degreesToRadians(normalizeLongitude(coordinates.longitude));
  const term1 = Math.sin(longitudeDifference);
  const term2 =
    Math.cos(degreesToRadians(coordinates.latitude)) *
    Math.tan(degreesToRadians(makkah.latitude));
  const term3 =
    Math.sin(degreesToRadians(coordinates.latitude)) *
    Math.cos(longitudeDifference);
  const angle = Math.atan2(term1, term2 - term3);

  return unwindAngle(radiansToDegrees(angle));
}
