/** Converts geometries to those of GeoJSON. */
import { CoordinatesError, type GmlGeometry, type Position } from "@gml-ts/parser";
import type { Position as GeoJsonPosition, Geometry } from "geojson";

import type { SystemOf } from "../reference-systems.js";
import { closed, counterclockwise, MIN_RING } from "../ring.js";
import { arcLine } from "./arcs.js";
import { centerArcLine } from "./center-arcs.js";
import {
  type Bounds,
  type GeographicOrder,
  inherit,
  type Inherited,
  type PositionReader,
  positionsOf,
  type Project,
} from "./positions.js";
import { heldBy, listOf, type Shape } from "./shape.js";

type Ring = GeoJsonPosition[];
type Polygon = Ring[];

/** Finds a geometry of the document by its id. */
export type FindGeometry = (id: string) => Shape | undefined;

export interface GeometryOptions {
  readonly find: FindGeometry;
  readonly project: Project;
  readonly systemOf: SystemOf;
  readonly orderOf: GeographicOrder;
  /** How many lines a circle is made of. */
  readonly arcSegments: number;
}

/** Converts a geometry that is in `bounds`. */
export type ConvertGeometry = (geometry: GmlGeometry, bounds: Bounds) => Geometry;

/** Geometries in others at most. More are a link that comes back to where it is. */
const MAX_DEPTH = 64;

function unsupported(kind: string | undefined): CoordinatesError {
  return new CoordinatesError(`<gml:${kind ?? "geometry"}> cannot be written as GeoJSON`);
}

/** One line of several that each begin where the one before ends. */
function join(lines: readonly (readonly Position[])[]): Position[] {
  const joined: Position[] = [];
  for (const line of lines) {
    const last = joined.at(-1);
    const [first] = line;
    const isSame = last !== undefined && first?.every((value, index) => value === last[index]);
    // Not `push(...line)`: a line can have more positions than a call can have arguments.
    for (const position of isSame ? line.slice(1) : line) {
      joined.push(position);
    }
  }
  return joined;
}

interface State extends Inherited {
  readonly depth: number;
}

/** Positions with the reference system that they are in. */
interface Line {
  readonly positions: readonly Position[];
  readonly srsName: string | undefined;
}

function within(shape: Shape, state: State): State {
  if (state.depth > MAX_DEPTH) {
    throw new CoordinatesError("a geometry is in itself");
  }
  return { ...inherit(shape, state), depth: state.depth + 1 };
}

/** A function that converts the geometries of a document. */
export function geometryConverter({
  find,
  project,
  systemOf,
  orderOf,
  arcSegments,
}: GeometryOptions): ConvertGeometry {
  /** The geometries in a property: those written there, or the one that it links to. */
  function follow(holder: Shape): readonly Shape[] {
    const held = heldBy(holder);
    const { href } = holder;
    if (held.length > 0 || href === undefined) {
      return held;
    }
    const target = href.startsWith("#") ? find(href.slice(1)) : undefined;
    if (target === undefined) {
      throw new CoordinatesError(`there is no geometry "${href}" in the document`);
    }
    return [target];
  }
  const reader: PositionReader = { follow, systemOf };

  const all = (...holders: readonly (Shape | readonly Shape[] | undefined)[]): Shape[] =>
    holders.flatMap(listOf).flatMap(follow);

  function centerArc(segment: Shape, state: State): Position[] {
    const order = orderOf(state.srsName);
    if (order === undefined) {
      throw new CoordinatesError(
        `<gml:${segment.kind}> can only be converted in WGS 84 and systems like it, not in "${state.srsName ?? ""}"`,
      );
    }
    const points = all(segment.pointProperty, segment.pointRep);
    const holders = [segment, segment.posList, ...listOf(segment.pos), ...points].concat(
      points.flatMap(({ pos }) => listOf(pos)),
    );
    if (holders.some((holder) => (holder?.srsName ?? state.srsName) !== state.srsName)) {
      throw new CoordinatesError(
        "the center of an arc has another reference system than its curve",
      );
    }
    const [center, ...more] = [segment, ...points].flatMap((shape) =>
      positionsOf(shape, state, reader),
    );
    if (center === undefined || more.length > 0) {
      throw new CoordinatesError("an arc needs one center");
    }
    return centerArcLine(segment, center, order, arcSegments);
  }

  function segmentLine(segment: Shape, state: State): Position[] {
    if (segment.kind === "ArcByCenterPoint" || segment.kind === "CircleByCenterPoint") {
      return centerArc(segment, state);
    }
    const positions = positionsOf(segment, state, reader);
    switch (segment.kind) {
      case "LineStringSegment":
      case "Geodesic":
      case "GeodesicString":
        return positions;
      case "Arc":
      case "ArcString":
      case "Circle": {
        if (positions.length < 3 || positions.length % 2 === 0) {
          throw new CoordinatesError(`an arc cannot have ${positions.length} positions`);
        }
        const arcs = Array.from({ length: (positions.length - 1) / 2 }, (_, index) => {
          const [a = [], b = [], c = []] = positions.slice(index * 2, index * 2 + 3);
          return arcLine([a, b, c], arcSegments, segment.kind === "Circle");
        });
        return join(arcs);
      }
      default:
        throw unsupported(segment.kind);
    }
  }

  function lineOf(shape: Shape, outer: State): Line {
    const state = within(shape, outer);
    const joined = (shapes: readonly Shape[]): Line => {
      const lines = shapes.map((part) => lineOf(part, state));
      const srsName = lines[0]?.srsName ?? state.srsName;
      if (lines.some((line) => line.srsName !== srsName)) {
        throw new CoordinatesError("the parts of a curve have different reference systems");
      }
      return { positions: join(lines.map(({ positions }) => positions)), srsName };
    };
    switch (shape.kind) {
      case "LineString":
      case "LinearRing": {
        // The reference system can also be on the positions themselves.
        const srsName = shape.posList?.srsName ?? listOf(shape.pos)[0]?.srsName ?? state.srsName;
        return { positions: positionsOf(shape, state, reader), srsName };
      }
      case "Curve": {
        const segments = all(shape.segments);
        return {
          positions: join(segments.map((segment) => segmentLine(segment, state))),
          srsName: state.srsName,
        };
      }
      case "CompositeCurve":
      case "Ring":
        return joined(all(shape.curveMember));
      case "OrientableCurve": {
        const line = joined(all(shape.baseCurve));
        return shape.orientation === "-"
          ? { ...line, positions: line.positions.toReversed() }
          : line;
      }
      default:
        throw unsupported(shape.kind);
    }
  }

  function projectedLine(shape: Shape, state: State): GeoJsonPosition[] {
    const { positions, srsName } = lineOf(shape, state);
    if (positions.length < 2) {
      throw new CoordinatesError(`a line cannot have ${positions.length} positions`);
    }
    return positions.map((position) => project(position, srsName));
  }

  function ringOf(shape: Shape, state: State, isOuter: boolean): Ring {
    const ring = closed(projectedLine(shape, state));
    if (ring.length < MIN_RING) {
      throw new CoordinatesError(`a ring cannot have ${ring.length} positions`);
    }
    return counterclockwise(ring) === isOuter ? ring : ring.toReversed();
  }

  function polygonOf(shape: Shape, state: State): Polygon {
    const [outer] = all(shape.exterior, shape.outerBoundaryIs);
    if (outer === undefined) {
      throw new CoordinatesError("a polygon needs an outer ring");
    }
    return [
      ringOf(outer, state, true),
      ...all(shape.interior, shape.innerBoundaryIs).map((ring) => ringOf(ring, state, false)),
    ];
  }

  /** The polygons of a surface, or of the surface of a solid. */
  function polygonsOf(shape: Shape, outer: State): Polygon[] {
    const state = within(shape, outer);
    const every = (shapes: readonly Shape[]) => shapes.flatMap((part) => polygonsOf(part, state));
    switch (shape.kind) {
      case "Polygon":
      case "PolygonPatch":
      case "Rectangle":
      case "Triangle":
        return [polygonOf(shape, state)];
      case "Surface":
      case "PolyhedralSurface":
      case "TriangulatedSurface":
      case "Tin":
        return every(all(shape.patches, shape.polygonPatches, shape.trianglePatches));
      case "CompositeSurface":
      case "Shell":
        return every(all(shape.surfaceMember));
      case "OrientableSurface":
        // The direction that it faces does not matter in GeoJSON.
        return every(all(shape.baseSurface));
      case "Solid":
        return every(all(shape.exterior, shape.interior));
      case "CompositeSolid":
        return every(all(shape.solidMember));
      default:
        throw unsupported(shape.kind);
    }
  }

  function pointOf(shape: Shape, outer: State): GeoJsonPosition {
    const state = within(shape, outer);
    const [position, ...more] = positionsOf(shape, state, reader);
    if (position === undefined || more.length > 0) {
      throw new CoordinatesError("a point needs one position");
    }
    return project(position, listOf(shape.pos)[0]?.srsName ?? state.srsName);
  }

  function convert(shape: Shape, outer: State): Geometry {
    const state = within(shape, outer);
    switch (shape.kind) {
      case "Point":
        return { type: "Point", coordinates: pointOf(shape, outer) };
      case "LineString":
      case "LinearRing":
      case "Curve":
      case "CompositeCurve":
      case "OrientableCurve":
      case "Ring":
        return { type: "LineString", coordinates: projectedLine(shape, outer) };
      case "Polygon":
      case "Surface":
      case "PolyhedralSurface":
      case "TriangulatedSurface":
      case "Tin":
      case "OrientableSurface": {
        const polygons = polygonsOf(shape, outer);
        const [first] = polygons;
        return polygons.length === 1 && first !== undefined
          ? { type: "Polygon", coordinates: first }
          : { type: "MultiPolygon", coordinates: polygons };
      }
      case "CompositeSurface":
      case "Shell":
      case "Solid":
      case "CompositeSolid":
        return { type: "MultiPolygon", coordinates: polygonsOf(shape, outer) };
      case "MultiPoint":
        return {
          type: "MultiPoint",
          coordinates: all(shape.pointMember, shape.pointMembers).map((point) =>
            pointOf(point, state),
          ),
        };
      case "MultiLineString":
      case "MultiCurve":
        return {
          type: "MultiLineString",
          coordinates: all(shape.lineStringMember, shape.curveMember, shape.curveMembers).map(
            (line) => projectedLine(line, state),
          ),
        };
      case "MultiPolygon":
      case "MultiSurface":
      case "MultiSolid":
        return {
          type: "MultiPolygon",
          coordinates: all(
            shape.polygonMember,
            shape.surfaceMember,
            shape.surfaceMembers,
            shape.solidMember,
            shape.solidMembers,
          ).flatMap((surface) => polygonsOf(surface, state)),
        };
      case "MultiGeometry":
        return {
          type: "GeometryCollection",
          geometries: all(shape.geometryMember, shape.geometryMembers).map((geometry) =>
            convert(geometry, state),
          ),
        };
      default:
        throw unsupported(shape.kind);
    }
  }

  return (geometry, bounds) =>
    convert(geometry, { srsName: bounds.srsName, dimension: undefined, bounds, depth: 0 });
}
