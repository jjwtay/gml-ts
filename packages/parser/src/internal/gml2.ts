import type { XmlAdapter } from "@xmlez/adapter";

import type { BuildGmlOptions, Gml2Document, ParseGmlVersionOptions } from "../types.js";
import { readXml } from "./read/document.js";
import { gml2Support } from "./support-gml2.js";
import { writeXml } from "./write/document.js";

/**
 * Parses a document as GML 2.1.2, whatever version it is, and without the
 * code for the other versions.
 *
 * @param xml - The GML document.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How a document that is not valid GML is read.
 * @returns The document; its geometries are typed by `@gml-ts/gml2`.
 * @throws `XmlDataError` from `@xmlez/adapter` when a geometry does not fit
 * the types, a {@link ServiceExceptionError} for the error report of a service, a
 * `TypeError` when the options make no sense, and what the adapter
 * throws when `xml` is not well-formed.
 */
export function parseGml(
  xml: string,
  adapter: XmlAdapter,
  options?: ParseGmlVersionOptions,
): Gml2Document {
  return { version: "2", ...readXml(adapter.parse(xml), gml2Support, options, true) };
}

/**
 * Writes a GML 2.1.2 document as XML, without the code for the other versions.
 *
 * @param document - The document, as `parseGml` returns it.
 * @param adapter - Serializes the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How the XML is written.
 * @returns The XML, without an XML declaration.
 * @throws `TypeError` when a name or the `prefix` cannot be used in XML.
 */
export function buildGml(
  document: Gml2Document,
  adapter: XmlAdapter,
  options?: BuildGmlOptions,
): string {
  return writeXml(document, gml2Support, adapter, options);
}
