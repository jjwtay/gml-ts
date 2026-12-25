import type { XmlAdapter, XmlDocument } from "@xmlez/adapter";

import type { GmlDocument, GmlVersion, ParseGmlOptions } from "../types.js";
import { GML_NAMESPACE } from "./namespaces.js";
import { defaultReadOptions } from "./read-options.js";
import { baseScope, readXml } from "./read/document.js";
import type { Part } from "./read/part.js";
import { findVersion, type VersionFound } from "./read/version.js";
import { gml2Readers } from "./read/geometries-gml2.js";
import { gml31Readers } from "./read/geometries-gml31.js";
import { gml32Readers } from "./read/geometries-gml32.js";

/** The version of a document as {@link parseGml} reads it with `options`, and what told it. */
export function detected(document: XmlDocument, options: ParseGmlOptions): VersionFound {
  const { namespaceAliases = {} } = options.read ?? defaultReadOptions;
  return findVersion(document, baseScope(options, GML_NAMESPACE), namespaceAliases);
}

/**
 * Tells which GML version a document is, without reading its features.
 *
 * GML 3.2 has a namespace of its own. GML 2 and 3.1 share one, and are told
 * apart by what the document has: elements that only one of them knows, then its
 * `xsi:schemaLocation`, then elements that GML 3.1 deprecates, such as
 * `<gml:coordinates>`, which count for GML 2. A document without any GML is 3.2.
 *
 * @param xml - The GML document.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @returns The version {@link parseGml} reads the document as.
 * @throws What the adapter throws when `xml` is not well-formed.
 */
export function detectGmlVersion(xml: string, adapter: XmlAdapter): GmlVersion {
  return detected(adapter.parse(xml), {}).version;
}

/**
 * Parses a GML document as the version it is; see {@link detectGmlVersion}.
 *
 * The root can be a collection of features, such as `<wfs:FeatureCollection>`, a
 * feature of any application schema, or a geometry. Features are read without
 * their schema: each property has text, a geometry, other features, or XML that
 * is kept as it is. Geometries are typed by the package of the version.
 *
 * When the version is known beforehand, `parseGml` of `@gml-ts/parser/gml2`,
 * `/gml31` or `/gml32` reads it without the code for the others.
 *
 * @param xml - The GML document.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - The version, and how a document that is not valid GML is read.
 * @returns The document with its version.
 * @throws `XmlDataError` from `@xmlez/adapter` when a geometry does not fit the
 * types, a {@link ServiceExceptionError} for the error report of a service, a
 * `TypeError` when the options make no sense, and what the adapter
 * throws when `xml` is not well-formed.
 *
 * @example
 * ```ts
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 * import { featuresOf, parseGml } from "@gml-ts/parser";
 *
 * const document = parseGml(xml, fastXmlParserAdapter);
 * for (const { feature } of featuresOf(document)) {
 *   console.log(feature.name, feature.id, feature.properties);
 * }
 * ```
 */
export function parseGml(
  xml: string,
  adapter: XmlAdapter,
  options: ParseGmlOptions = {},
): GmlDocument {
  const document = adapter.parse(xml);
  const { version = detected(document, options).version } = options;
  return readAs(version, document, options);
}

/** Reads a document as `version`, which `options` has when the caller chose it. */
export function readAs(
  version: GmlVersion,
  document: XmlDocument,
  options: ParseGmlOptions,
  part?: Part,
): GmlDocument {
  const force = options.version !== undefined;
  switch (version) {
    case "2":
      return { version: "2", ...readXml(document, gml2Readers, options, force, part) };
    case "3.1":
      return { version: "3.1", ...readXml(document, gml31Readers, options, force, part) };
    case "3.2":
      return { version: "3.2", ...readXml(document, gml32Readers, options, force, part) };
  }
}
