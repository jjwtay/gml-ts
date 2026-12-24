/** Arcs and circles given by their center and a radius, as lines. */
import { CoordinatesError, type Position } from "@gml-ts/parser";

import { destination } from "./geodesic.js";
import { degreesOf, metresOf } from "./measures.js";
import type { Shape } from "./shape.js";

const TURN = 360;
/** More than what is lost in converting angles to degrees. */
const TOLERANCE = 1e-9;

/** Where an arc begins and how far it goes, in degrees. Below zero it goes backwards. */
interface Sweep {
  readonly start: number;
  readonly sweep: number;
}

function sweepOf({ kind, startAngle, endAngle }: Shape): Sweep {
  if (kind === "CircleByCenterPoint") {
    return { start: 0, sweep: TURN };
  }
  if (startAngle === undefined || endAngle === undefined) {
    throw new CoordinatesError(`<gml:${kind}> needs a startAngle and an endAngle`);
  }
  const start = degreesOf(startAngle);
  const sweep = degreesOf(endAngle) - start;
  if (!Number.isFinite(sweep) || Math.abs(sweep) > TURN + TOLERANCE) {
    throw new CoordinatesError(`an arc cannot go from ${start} to ${start + sweep}: over one turn`);
  }
  // GML calls a circle an arc whose angles are the same.
  return { start, sweep: sweep === 0 ? TURN : sweep };
}

/**
 * The positions of an arc around `center`, in the order of its axes, which are
 * longitude and latitude in the order `axisOrder`. Every one is at the radius
 * from the center on the ground. A circle has `perCircle` lines.
 *
 * Angles begin at the first axis and grow towards the second: clockwise from the
 * north with the latitude first, and otherwise counterclockwise from the east.
 */
export function centerArcLine(
  segment: Shape,
  center: Position,
  axisOrder: "xy" | "yx",
  perCircle: number,
): Position[] {
  const isLatitudeFirst = axisOrder === "yx";
  const [first = Number.NaN, second = Number.NaN, ...heights] = center;
  const [longitude, latitude] = isLatitudeFirst ? [second, first] : [first, second];
  if (!(Math.abs(latitude) <= 90)) {
    throw new CoordinatesError(`the center of an arc has the latitude ${latitude}`);
  }
  const radius = segment.radius === undefined ? Number.NaN : metresOf(segment.radius);
  if (!(radius > 0 && Number.isFinite(radius))) {
    throw new CoordinatesError(`an arc cannot have a radius of ${segment.radius?.value}`);
  }
  const { start, sweep } = sweepOf(segment);
  const place = { longitude, latitude };
  // Beyond a pole the longitude is on the other side of the earth.
  const isBeyondPole = [0, 180].some(
    (azimuth) => Math.abs(destination(place, azimuth, radius).longitude - longitude) > 90,
  );
  if (isBeyondPole) {
    throw new CoordinatesError("an arc cannot be around a pole");
  }

  const at = (angle: number): Position => {
    const reached = destination(place, isLatitudeFirst ? angle : 90 - angle, radius);
    return isLatitudeFirst
      ? [reached.latitude, reached.longitude, ...heights]
      : [reached.longitude, reached.latitude, ...heights];
  };
  const isCircle = Math.abs(sweep) >= TURN - TOLERANCE;
  // Less a little, so that a quarter is not a line more because of rounding.
  const steps = Math.max(isCircle ? 3 : 2, Math.ceil((Math.abs(sweep) / TURN) * perCircle - 1e-9));
  const positions = Array.from({ length: steps }, (_, index) =>
    at(start + (sweep * index) / steps),
  );
  const [begin = at(start)] = positions;
  return [...positions, isCircle ? begin : at(start + sweep)];
}
