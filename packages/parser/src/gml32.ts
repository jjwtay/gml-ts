/**
 * Entry point `@gml-ts/parser/gml32`: parses and builds GML 3.2.1 only, and has
 * a parse and a build function for each of its global elements, typed by
 * `@gml-ts/gml32`. Re-exports only.
 */
export * from "./generated/gml32.xml.js";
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
export { buildGml, parseGml, parseGmlStream } from "./internal/gml32.js";
export { defaultReadOptions, strictReadOptions } from "./internal/read-options.js";
export { ServiceExceptionError } from "./internal/service-exception.js";
export type { ServiceException } from "./internal/service-exception.js";
export { parseSrsName } from "./internal/srs-name.js";
export type { SrsName } from "./internal/srs-name.js";
export type {
  BuildGmlOptions,
  Gml32Document,
  GmlBatchOptions,
  GmlReadOptions,
  GmlReadReport,
  ParseGmlVersionOptions,
  ParseGmlVersionStreamOptions,
} from "./types.js";
