/** Finds the geometries of a document by their ids, for the links between them. */
import type { GmlDocument, GmlGeometry, GmlProperty } from "@gml-ts/parser";
import { featuresOf } from "@gml-ts/parser";

import type { FindGeometry } from "./geometry.js";
import type { Shape } from "./shape.js";

/** Properties that have elements of one kind, which they do not say. */
const KIND_OF_PROPERTY = new Set(["Point", "LineString", "LinearRing", "Polygon", "Shell"]);

/** The geometries in `properties`, and in what other schemas add to them. */
function* geometriesIn(properties: readonly GmlProperty[] = []): Generator<GmlGeometry> {
  for (const property of properties) {
    if (property.kind === "geometry") {
      yield property.geometry;
      yield* geometriesIn(property.element?.properties);
    }
  }
}

function* geometriesOf(document: GmlDocument): Generator<GmlGeometry> {
  if (document.content.kind === "Geometry") {
    yield document.content.geometry;
    yield* geometriesIn(document.content.element?.properties);
  }
  for (const { feature } of featuresOf(document)) {
    yield* geometriesIn(feature.properties);
  }
}

/** Adds `value` and all in it that has an id. */
function collect(value: unknown, name: string, found: Map<string, Shape>): void {
  if (Array.isArray(value)) {
    // A list of numbers has nothing in it, and can be long.
    if (typeof value[0] === "object") {
      for (const item of value) {
        collect(item, name, found);
      }
    }
    return;
  }
  if (typeof value !== "object" || value === null) {
    return;
  }
  const shape: Shape = value;
  const id = shape.id ?? shape.gid;
  const kind = shape.kind ?? (KIND_OF_PROPERTY.has(name) ? name : undefined);
  if (id !== undefined && kind !== undefined && !found.has(id)) {
    found.set(id, { ...shape, kind });
  }
  for (const [key, inner] of Object.entries(value)) {
    collect(inner, key, found);
  }
}

/** Finds geometries of `document` by id. It is gone through when the first is asked for. */
export function geometryFinder(document: GmlDocument): FindGeometry {
  let found: Map<string, Shape> | undefined;
  return (id) => {
    if (found === undefined) {
      found = new Map();
      for (const geometry of geometriesOf(document)) {
        collect(geometry, "", found);
      }
    }
    return found.get(id);
  };
}
