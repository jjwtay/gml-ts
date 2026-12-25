/**
 * Public API entry point for @gml-ts/parser. Re-exports only.
 */
export { buildGml } from "./internal/build.js";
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
export { detectGmlVersion, parseGml } from "./internal/parse.js";
export { parseGmlStream } from "./internal/stream.js";
export { defaultReadOptions, strictReadOptions } from "./internal/read-options.js";
export { ServiceExceptionError } from "./internal/service-exception.js";
export type { ServiceException } from "./internal/service-exception.js";
export { parseSrsName } from "./internal/srs-name.js";
export type { SrsName } from "./internal/srs-name.js";
export type {
  BuildGmlOptions,
  Gml2Document,
  Gml31Document,
  Gml32Document,
  GmlBatchOptions,
  GmlBoundedBy,
  GmlContent,
  GmlDocument,
  GmlDocumentContent,
  GmlFeature,
  GmlFeatureCollection,
  GmlFeatureReference,
  GmlFeaturesProperty,
  GmlGeometry,
  GmlGeometryContent,
  GmlGeometryElement,
  GmlGeometryProperty,
  GmlProperty,
  GmlReadOptions,
  GmlReadReport,
  GmlTextProperty,
  GmlVersion,
  GmlXmlProperty,
  ParseGmlOptions,
  ParseGmlStreamOptions,
  ParseGmlVersionOptions,
  ParseGmlVersionStreamOptions,
} from "./types.js";
