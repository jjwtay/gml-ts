import type { XmlAdapter, XmlInput } from "@xmlez/adapter";

import type {
  BuildGmlOptions,
  Gml32Document,
  ParseGmlVersionOptions,
  ParseGmlVersionStreamOptions,
} from "../types.js";
import { readXml } from "./read/document.js";
import { gml32Readers } from "./read/geometries-gml32.js";
import { readParts } from "./read/split.js";
import { writeXml } from "./write/document.js";
import { gml32Writers } from "./write/geometries-gml32.js";

/**
 * Parses a document as GML 3.2.1, whatever version it is, and without the
 * code for the other versions.
 *
 * @param xml - The GML document.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How a document that is not valid GML is read.
 * @returns The document; its geometries are typed by `@gml-ts/gml32`.
 * @throws `XmlDataError` from `@xmlez/adapter` when a geometry does not fit
 * the types, a {@link ServiceExceptionError} for the error report of a service, a
 * `TypeError` when the options make no sense, and what the adapter
 * throws when `xml` is not well-formed.
 */
export function parseGml(
  xml: string,
  adapter: XmlAdapter,
  options?: ParseGmlVersionOptions,
): Gml32Document {
  return { version: "3.2", ...readXml(adapter.parse(xml), gml32Readers, options, true) };
}

/**
 * Reads a source that is too large for the memory in parts, as GML 3.2.1,
 * whatever version it is, and without the code for the other versions. See
 * `parseGmlStream` of `@gml-ts/parser` for what the documents have.
 *
 * @param input - The source: a stream, or chunks of text or bytes.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How large the documents are, and how one that is not valid GML is read.
 * @returns The documents, each made when it is asked for.
 * @throws What `parseGml` throws, after the documents before it.
 */
export function parseGmlStream(
  input: XmlInput,
  adapter: XmlAdapter,
  options: ParseGmlVersionStreamOptions = {},
): AsyncGenerator<Gml32Document, void, undefined> {
  return readParts(input, adapter, options, (document, part) => ({
    version: "3.2",
    ...readXml(document, gml32Readers, options, true, part),
  }));
}

/**
 * Writes a GML 3.2.1 document as XML, without the code for the other versions.
 *
 * @param document - The document, as `parseGml` returns it.
 * @param adapter - Serializes the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How the XML is written.
 * @returns The XML, without an XML declaration.
 * @throws `TypeError` when a name or the `prefix` cannot be used in XML.
 */
export function buildGml(
  document: Gml32Document,
  adapter: XmlAdapter,
  options?: BuildGmlOptions,
): string {
  return writeXml(document, gml32Writers, adapter, options);
}
