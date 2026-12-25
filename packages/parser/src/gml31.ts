/**
 * Entry point `@gml-ts/parser/gml31`: parses and builds GML 3.1.1 only, and has
 * a parse and a build function for each of its global elements, typed by
 * `@gml-ts/gml31`. Re-exports only.
 */
export * from "./generated/gml31.xml.js";
export {
  CoordinatesError,
  formatCoordinates,
  formatPosList,
  parseCoordinates,
  parsePosList,
} from "./internal/coordinates.js";
export type { CoordinatesText, Position } from "./internal/coordinates.js";
export { featuresOf } from "./internal/features-of.js";
export type { VisitedFeature } from "./internal/features-of.js";
export { buildGml, parseGml, parseGmlStream } from "./internal/gml31.js";
export { defaultReadOptions, strictReadOptions } from "./internal/read-options.js";
export { ServiceExceptionError } from "./internal/service-exception.js";
export type { ServiceException } from "./internal/service-exception.js";
export { parseSrsName } from "./internal/srs-name.js";
export type { SrsName } from "./internal/srs-name.js";
export type {
  BuildGmlOptions,
  Gml31Document,
  GmlBatchOptions,
  GmlReadOptions,
  GmlReadReport,
  ParseGmlVersionOptions,
  ParseGmlVersionStreamOptions,
} from "./types.js";
