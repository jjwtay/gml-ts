/** Finds the geometry of a feature. */
import type { GmlFeature, GmlGeometryProperty } from "@gml-ts/parser";

import type { ToGeoJsonOptions } from "../../types.js";

export interface MainGeometry {
  readonly property: GmlGeometryProperty;
  /** The features that it is in, from the outermost. */
  readonly path: readonly GmlFeature[];
}

/**
 * The property with the geometry of the last feature of `path`: its own, and
 * with `geometrySearch: "nested"` otherwise the first of the features in it.
 */
export function mainGeometry(
  path: readonly GmlFeature[],
  feature: GmlFeature,
  options: ToGeoJsonOptions,
): MainGeometry | undefined {
  const { geometry, geometrySearch = "own" } = options;
  for (const property of feature.properties) {
    if (property.kind === "geometry" && (geometry === undefined || property.name === geometry)) {
      return { property, path };
    }
  }
  if (geometrySearch === "own") {
    return undefined;
  }
  for (const property of feature.properties) {
    for (const inner of property.kind === "features" ? property.features : []) {
      const found = mainGeometry([...path, inner], inner, options);
      if (found !== undefined) {
        return found;
      }
    }
  }
  return undefined;
}
