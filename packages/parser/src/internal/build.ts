import type { XmlAdapter } from "@xmlez/adapter";

import type { BuildGmlOptions, GmlDocument } from "../types.js";
import { gml2Support } from "./support-gml2.js";
import { gml31Support } from "./support-gml31.js";
import { gml32Support } from "./support-gml32.js";
import { writeXml } from "./write/document.js";

/**
 * Writes a GML document as XML, as the version it says it is.
 *
 * @param document - The document, as {@link parseGml} returns it.
 * @param adapter - Serializes the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How the XML is written.
 * @returns The XML, without an XML declaration.
 * @throws `TypeError` when a name or the `prefix` cannot be used in XML.
 *
 * @example
 * ```ts
 * const xml = buildGml(
 *   {
 *     version: "3.2",
 *     namespaces: { app: "http://example.com/app" },
 *     content: {
 *       kind: "Feature",
 *       name: "Road",
 *       namespace: "http://example.com/app",
 *       id: "r1",
 *       properties: [
 *         { kind: "text", name: "lanes", namespace: "http://example.com/app", text: "2" },
 *       ],
 *     },
 *   },
 *   fastXmlParserAdapter,
 * );
 * ```
 */
export function buildGml(
  document: GmlDocument,
  adapter: XmlAdapter,
  options?: BuildGmlOptions,
): string {
  switch (document.version) {
    case "2":
      return writeXml(document, gml2Support, adapter, options);
    case "3.1":
      return writeXml(document, gml31Support, adapter, options);
    case "3.2":
      return writeXml(document, gml32Support, adapter, options);
  }
}
