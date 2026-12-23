/** Writes geometries of GeoJSON as those of each version of GML. */
import {
  CoordinatesError,
  formatCoordinates,
  formatPosList,
  type GmlGeometry,
  type GmlVersion,
  type Position,
} from "@gml-ts/parser";
import type { Geometry, Position as GeoJsonPosition } from "geojson";

import { closed } from "../ring.js";

export interface GeometryContext {
  /** The positions in the reference system and the order to write. */
  readonly project: (position: GeoJsonPosition) => Position;
  /** Gives an id for a geometry. */
  readonly nextId: () => string;
}

/** Writes a geometry. That it is in others is known from `srsName`, which only the outermost has. */
export type GeometryWriter<V extends GmlVersion> = (
  geometry: Geometry,
  srsName: string | undefined,
  context: GeometryContext,
) => GmlGeometry<V>;

const srs = (srsName: string | undefined) => (srsName === undefined ? {} : { srsName });

/** The value of a `<gml:posList>`, with its dimension where it is not two. */
function posList(positions: readonly GeoJsonPosition[], { project }: GeometryContext) {
  const projected = positions.map(project);
  const dimension = projected[0]?.length ?? 2;
  return {
    ...(dimension === 2 ? {} : { srsDimension: dimension }),
    value: formatPosList(projected),
  };
}

function rings(polygon: readonly (readonly GeoJsonPosition[])[]) {
  const [outer, ...inner] = polygon.map(closed);
  if (outer === undefined) {
    throw new CoordinatesError("a polygon needs an outer ring");
  }
  return { outer, inner };
}

export const writeGml2: GeometryWriter<"2"> = (geometry, srsName, context) => {
  const coordinates = (positions: readonly GeoJsonPosition[]) => ({
    coordinates: { value: formatCoordinates(positions.map(context.project)) },
  });
  const polygonOf = (polygon: readonly (readonly GeoJsonPosition[])[]) => {
    const { outer, inner } = rings(polygon);
    return {
      outerBoundaryIs: { LinearRing: coordinates(outer) },
      ...(inner.length === 0
        ? {}
        : { innerBoundaryIs: inner.map((ring) => ({ LinearRing: coordinates(ring) })) }),
    };
  };
  switch (geometry.type) {
    case "Point":
      return { kind: "Point", ...srs(srsName), ...coordinates([geometry.coordinates]) };
    case "LineString":
      return { kind: "LineString", ...srs(srsName), ...coordinates(geometry.coordinates) };
    case "Polygon":
      return { kind: "Polygon", ...srs(srsName), ...polygonOf(geometry.coordinates) };
    case "MultiPoint":
      return {
        kind: "MultiPoint",
        ...srs(srsName),
        pointMember: geometry.coordinates.map((position) => ({ Point: coordinates([position]) })),
      };
    case "MultiLineString":
      return {
        kind: "MultiLineString",
        ...srs(srsName),
        lineStringMember: geometry.coordinates.map((line) => ({ LineString: coordinates(line) })),
      };
    case "MultiPolygon":
      return {
        kind: "MultiPolygon",
        ...srs(srsName),
        polygonMember: geometry.coordinates.map((polygon) => ({ Polygon: polygonOf(polygon) })),
      };
    case "GeometryCollection":
      return {
        kind: "MultiGeometry",
        ...srs(srsName),
        geometryMember: geometry.geometries.map((inner) => ({
          kind: "geometryMember",
          _Geometry: writeGml2(inner, undefined, context),
        })),
      };
  }
};

export const writeGml31: GeometryWriter<"3.1"> = (geometry, srsName, context) => {
  const list = (positions: readonly GeoJsonPosition[]) => ({
    posList: posList(positions, context),
  });
  const point = (position: GeoJsonPosition) => ({ pos: { value: context.project(position) } });
  const ring = (positions: readonly GeoJsonPosition[]) =>
    ({ _Ring: { kind: "LinearRing", ...list(positions) } }) as const;
  const polygonOf = (polygon: readonly (readonly GeoJsonPosition[])[]) => {
    const { outer, inner } = rings(polygon);
    return {
      kind: "Polygon",
      exterior: { kind: "exterior", ...ring(outer) },
      ...(inner.length === 0
        ? {}
        : { interior: inner.map((hole) => ({ kind: "interior", ...ring(hole) }) as const) }),
    } as const;
  };
  switch (geometry.type) {
    case "Point":
      return { kind: "Point", ...srs(srsName), ...point(geometry.coordinates) };
    case "LineString":
      return { kind: "LineString", ...srs(srsName), ...list(geometry.coordinates) };
    case "Polygon":
      return { ...srs(srsName), ...polygonOf(geometry.coordinates) };
    case "MultiPoint":
      return {
        kind: "MultiPoint",
        ...srs(srsName),
        pointMember: geometry.coordinates.map((position) => ({ Point: point(position) })),
      };
    case "MultiLineString":
      return {
        kind: "MultiCurve",
        ...srs(srsName),
        curveMember: geometry.coordinates.map((line) => ({
          _Curve: { kind: "LineString", ...list(line) },
        })),
      };
    case "MultiPolygon":
      return {
        kind: "MultiSurface",
        ...srs(srsName),
        surfaceMember: geometry.coordinates.map((polygon) => ({ _Surface: polygonOf(polygon) })),
      };
    case "GeometryCollection":
      return {
        kind: "MultiGeometry",
        ...srs(srsName),
        geometryMember: geometry.geometries.map((inner) => ({
          _Geometry: writeGml31(inner, undefined, context),
        })),
      };
  }
};

export const writeGml32: GeometryWriter<"3.2"> = (geometry, srsName, context) => {
  const base = { id: context.nextId(), ...srs(srsName) };
  const list = (positions: readonly GeoJsonPosition[]) => ({
    posList: posList(positions, context),
  });
  const point = (position: GeoJsonPosition) => ({ pos: { value: context.project(position) } });
  const ring = (positions: readonly GeoJsonPosition[]) =>
    ({ AbstractRing: { kind: "LinearRing", ...list(positions) } }) as const;
  const polygonOf = (polygon: readonly (readonly GeoJsonPosition[])[]) => {
    const { outer, inner } = rings(polygon);
    return {
      kind: "Polygon",
      exterior: ring(outer),
      ...(inner.length === 0 ? {} : { interior: inner.map(ring) }),
    } as const;
  };
  switch (geometry.type) {
    case "Point":
      return { kind: "Point", ...base, ...point(geometry.coordinates) };
    case "LineString":
      return { kind: "LineString", ...base, ...list(geometry.coordinates) };
    case "Polygon":
      return { ...base, ...polygonOf(geometry.coordinates) };
    case "MultiPoint":
      return {
        kind: "MultiPoint",
        ...base,
        pointMember: geometry.coordinates.map((position) => ({
          Point: { id: context.nextId(), ...point(position) },
        })),
      };
    case "MultiLineString":
      return {
        kind: "MultiCurve",
        ...base,
        curveMember: geometry.coordinates.map((line) => ({
          AbstractCurve: { kind: "LineString", id: context.nextId(), ...list(line) },
        })),
      };
    case "MultiPolygon":
      return {
        kind: "MultiSurface",
        ...base,
        surfaceMember: geometry.coordinates.map((polygon) => ({
          AbstractSurface: { id: context.nextId(), ...polygonOf(polygon) },
        })),
      };
    case "GeometryCollection":
      return {
        kind: "MultiGeometry",
        ...base,
        geometryMember: geometry.geometries.map((inner) => ({
          AbstractGeometry: writeGml32(inner, undefined, context),
        })),
      };
  }
};
