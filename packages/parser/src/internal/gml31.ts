import type { XmlAdapter } from "@xmlez/adapter";

import type { BuildGmlOptions, Gml31Document, ParseGmlVersionOptions } from "../types.js";
import { readXml } from "./read/document.js";
import { gml31Support } from "./support-gml31.js";
import { writeXml } from "./write/document.js";

/**
 * Parses a document as GML 3.1.1, whatever version it is, and without the
 * code for the other versions.
 *
 * @param xml - The GML document.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How a document that is not valid GML is read.
 * @returns The document; its geometries are typed by `@gml-ts/gml31`.
 * @throws `XmlDataError` from `@xmlez/adapter` when a geometry does not fit
 * the types, a {@link ServiceExceptionError} for the error report of a service, a
 * `TypeError` when the options make no sense, and what the adapter
 * throws when `xml` is not well-formed.
 */
export function parseGml(
  xml: string,
  adapter: XmlAdapter,
  options?: ParseGmlVersionOptions,
): Gml31Document {
  return { version: "3.1", ...readXml(adapter.parse(xml), gml31Support, options, true) };
}

/**
 * Writes a GML 3.1.1 document as XML, without the code for the other versions.
 *
 * @param document - The document, as `parseGml` returns it.
 * @param adapter - Serializes the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How the XML is written.
 * @returns The XML, without an XML declaration.
 * @throws `TypeError` when a name or the `prefix` cannot be used in XML.
 */
export function buildGml(
  document: Gml31Document,
  adapter: XmlAdapter,
  options?: BuildGmlOptions,
): string {
  return writeXml(document, gml31Support, adapter, options);
}
