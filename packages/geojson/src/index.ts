/**
 * Public API entry point for @gml-ts/geojson. Re-exports only.
 */
export { fromGeoJson } from "./internal/from-geojson.js";
export { toGeoJson } from "./internal/to-geojson.js";
export type {
  FromGeoJsonOptions,
  GeoJsonInput,
  GmlProperties,
  ToGeoJsonOptions,
  ToGeoJsonReport,
  ValueFunction,
} from "./types.js";
