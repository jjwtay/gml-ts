/** Points at a distance on the ellipsoid of WGS 84. */

/** The longitude and latitude of a point, in degrees. */
export interface Place {
  readonly longitude: number;
  readonly latitude: number;
}

/** The half axes of the ellipsoid, in metres, and its flattening. */
const MAJOR = 6_378_137;
const FLATTENING = 1 / 298.257_223_563;
const MINOR = MAJOR * (1 - FLATTENING);

const RADIANS = Math.PI / 180;
/** Of an angle in radians: less than a micrometre on the ground. */
const PRECISION = 1e-13;
const MAX_ROUNDS = 100;

/**
 * The point `distance` metres from another in the direction `azimuth`, in degrees
 * clockwise from the north. This is the direct formula of T. Vincenty (1975).
 * The longitude can be beyond 180 degrees, so that it has no jump there.
 */
export function destination(
  { longitude, latitude }: Place,
  azimuth: number,
  distance: number,
): Place {
  const direction = azimuth * RADIANS;
  const sinDirection = Math.sin(direction);
  const cosDirection = Math.cos(direction);
  const reduced = Math.atan((1 - FLATTENING) * Math.tan(latitude * RADIANS));
  const sinReduced = Math.sin(reduced);
  const cosReduced = Math.cos(reduced);
  const toEquator = Math.atan2(Math.tan(reduced), cosDirection);
  /** The sine of the azimuth where the line crosses the equator. */
  const sinEquator = cosReduced * sinDirection;
  const cosSquared = 1 - sinEquator ** 2;
  const u2 = (cosSquared * (MAJOR ** 2 - MINOR ** 2)) / MINOR ** 2;
  const a = 1 + (u2 / 16_384) * (4096 + u2 * (-768 + u2 * (320 - 175 * u2)));
  const b = (u2 / 1024) * (256 + u2 * (-128 + u2 * (74 - 47 * u2)));

  const onSphere = distance / (MINOR * a);
  let arc = onSphere;
  let middle = Math.cos(2 * toEquator + arc);
  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    const sin = Math.sin(arc);
    const inner =
      Math.cos(arc) * (-1 + 2 * middle ** 2) -
      (b / 6) * middle * (-3 + 4 * sin ** 2) * (-3 + 4 * middle ** 2);
    const next = onSphere + b * sin * (middle + (b / 4) * inner);
    const change = Math.abs(next - arc);
    arc = next;
    middle = Math.cos(2 * toEquator + arc);
    if (change < PRECISION) {
      break;
    }
  }

  const sin = Math.sin(arc);
  const cos = Math.cos(arc);
  const across = sinReduced * sin - cosReduced * cos * cosDirection;
  const reached = Math.atan2(
    sinReduced * cos + cosReduced * sin * cosDirection,
    (1 - FLATTENING) * Math.hypot(sinEquator, across),
  );
  const turned = Math.atan2(sin * sinDirection, cosReduced * cos - sinReduced * sin * cosDirection);
  const c = (FLATTENING / 16) * cosSquared * (4 + FLATTENING * (4 - 3 * cosSquared));
  const correction =
    (1 - c) *
    FLATTENING *
    sinEquator *
    (arc + c * sin * (middle + c * cos * (-1 + 2 * middle ** 2)));
  return {
    longitude: longitude + (turned - correction) / RADIANS,
    latitude: reached / RADIANS,
  };
}
