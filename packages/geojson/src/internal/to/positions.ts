/** The positions that a geometry has, and their conversion to those of GeoJSON. */
import { CoordinatesError, parseCoordinates, parsePosList, type Position } from "@gml-ts/parser";
import type { Position as GeoJsonPosition } from "geojson";

import type { ToGeoJsonOptions } from "../../types.js";
import { type SystemOf, unknownOrder } from "../reference-systems.js";
import { listOf, type Shape } from "./shape.js";

/** What the bounds of a feature or collection say about the geometries in it. */
export interface Bounds {
  readonly srsName: string | undefined;
  /** How many numbers a position has. */
  readonly dimension: number | undefined;
}

/** What a geometry has from those it is in. */
export interface Inherited {
  readonly srsName: string | undefined;
  readonly dimension: number | undefined;
  readonly bounds: Bounds;
}

/** `inherited`, with what `shape` says itself. */
export function inherit(shape: Shape, inherited: Inherited): Inherited {
  return {
    ...inherited,
    srsName: shape.srsName ?? inherited.srsName,
    dimension: shape.srsDimension ?? inherited.dimension,
  };
}

/** Converts positions of one reference system to GeoJSON. */
export type Project = (position: Position, srsName: string | undefined) => GeoJsonPosition;

function numbersOf({ value }: Shape): readonly number[] {
  if (value === undefined || typeof value === "string") {
    throw new CoordinatesError("expected a list of numbers");
  }
  return value;
}

/**
 * How many numbers a position has where the geometry does not say. The bounds are
 * for geometries of the same reference system, and can be wrong.
 */
function guessDimension(length: number, { srsName, bounds }: Inherited): number {
  const { dimension = 0 } = bounds;
  if (dimension >= 2 && srsName === bounds.srsName && length % dimension === 0) {
    return dimension;
  }
  return length % 2 !== 0 && length % 3 === 0 ? 3 : 2;
}

/** What it takes to read the positions of a document. */
export interface PositionReader {
  /** The geometries in a property. */
  readonly follow: (holder: Shape) => readonly Shape[];
  readonly systemOf: SystemOf;
}

function ofPosList(list: Shape, inherited: Inherited, systemOf: SystemOf): Position[] {
  const numbers = numbersOf(list);
  const inside = inherit(list, inherited);
  const { srsName } = inside;
  const dimension =
    inside.dimension ?? (srsName === undefined ? undefined : systemOf(srsName).dimension);
  return parsePosList(numbers, dimension ?? guessDimension(numbers.length, inside));
}

function ofCoord({ X, Y, Z }: Shape): Position {
  return [X, Y, Z].filter((value) => value !== undefined);
}

/** A `<pos>`, a `<coord>`, or a property with a point. */
function ofItem(item: Shape, inherited: Inherited, reader: PositionReader) {
  if (item.kind === "coord") {
    return [ofCoord(item)];
  }
  return item.value === undefined
    ? reader.follow(item).flatMap((point) => positionsOf(point, inherited, reader))
    : [numbersOf(item)];
}

/** Every position directly in `shape`, as the document has them. */
export function positionsOf(
  shape: Shape,
  inherited: Inherited,
  reader: PositionReader,
): Position[] {
  const { posList, items = [], pos, coordinates, coord } = shape;
  const inside = inherit(shape, inherited);
  const positions = [
    ...items.flatMap((item) => ofItem(item, inside, reader)),
    ...listOf(pos).map(numbersOf),
    ...(posList === undefined ? [] : ofPosList(posList, inside, reader.systemOf)),
    ...(typeof coordinates?.value === "string"
      ? parseCoordinates({ ...coordinates, value: coordinates.value })
      : []),
    ...listOf(coord).map(ofCoord),
  ];
  for (const position of positions) {
    if (position.length < 2 || !position.every(Number.isFinite)) {
      throw new CoordinatesError(
        `expected a position of two or more numbers, got [${position.join(", ")}]`,
      );
    }
  }
  return positions;
}

/** The largest latitude. Programs round one at the pole to a little more. */
const MAX_LATITUDE = 90.01;

/**
 * The order of the axes of a reference system whose coordinates are longitudes and
 * latitudes in WGS 84 or close to it, and `undefined` for any other.
 */
export type GeographicOrder = (srsName: string | undefined) => "xy" | "yx" | undefined;

/** Tells the {@link GeographicOrder} that the options ask for. */
export function geographicOrder(
  { axisOrder = "auto", reproject }: ToGeoJsonOptions,
  systemOf: SystemOf,
): GeographicOrder {
  return (srsName) => {
    // Without a reference system the coordinates are those of GeoJSON, unless they are converted.
    const system = srsName === undefined ? undefined : systemOf(srsName);
    const isGeographic = system === undefined ? reproject === undefined : system.isLikeWgs84;
    const known = system === undefined ? "xy" : system.axisOrder;
    return isGeographic ? (axisOrder === "auto" ? known : axisOrder) : undefined;
  };
}

/** The conversion of positions that the options ask for. */
export function projection(
  { axisOrder = "auto", reproject }: ToGeoJsonOptions,
  systemOf: SystemOf,
): Project {
  return (position, srsName) => {
    const system = srsName === undefined ? undefined : systemOf(srsName);
    // Without a reference system the order is that of GeoJSON.
    const known = system === undefined ? "xy" : system.axisOrder;
    const order = axisOrder === "auto" ? known : axisOrder;
    const [first = 0, second = 0, ...rest] = position;
    const xy = order === "yx" ? [second, first, ...rest] : [first, second, ...rest];
    if (reproject === undefined && system?.isLikeWgs84 === false) {
      throw new CoordinatesError(
        `"${srsName}" does not have the coordinates of GeoJSON: give the option reproject`,
      );
    }
    if (order === undefined) {
      throw new CoordinatesError(unknownOrder(srsName));
    }
    const [x = Number.NaN, y = Number.NaN, z] = reproject ? reproject(xy, srsName) : xy;
    const isOutside = reproject === undefined && (Math.abs(x) > 360 || Math.abs(y) > MAX_LATITUDE);
    if (isOutside || !Number.isFinite(x) || !Number.isFinite(y)) {
      throw new CoordinatesError(`[${x}, ${y}] is not a longitude and a latitude`);
    }
    return z === undefined || !Number.isFinite(z) ? [x, y] : [x, y, z];
  };
}
