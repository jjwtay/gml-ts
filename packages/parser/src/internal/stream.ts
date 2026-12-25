import { XmlDataError } from "@xmlez/adapter";
import type { XmlAdapter, XmlInput } from "@xmlez/adapter";

import type { GmlDocument, GmlVersion, ParseGmlStreamOptions } from "../types.js";
import { detected, readAs } from "./parse.js";
import { readParts } from "./read/split.js";
import { contradicts } from "./read/version.js";

/**
 * Reads a GML source that is too large for the memory in parts, while it arrives.
 *
 * Each document is one that {@link parseGml} could have given: the collection
 * with some of its members, for {@link featuresOf}, `toGeoJson` of
 * `@gml-ts/geojson` and {@link buildGml}. The memory that is needed depends on
 * the largest member and not on the source.
 *
 * - The attributes of the collection, and what comes before its first member, such as
 *   its `boundedBy`, are in every document. What comes later is in one.
 * - A `boundedBy` after members is not known when they are read. `onReport` is
 *   told of it, with the reason `"lateBounds"`.
 * - A link to a geometry in another document cannot be followed.
 * - A large collection that is a member of another is in several documents too.
 * - A source that is a feature or a geometry is one document.
 *
 * @param input - The source: the `body` of a `Response`, a stream of Node.js, or
 * chunks of text or bytes in anything iterable.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - The version, how large the documents are, and how one that is not valid GML is read.
 * @returns The documents, each made when it is asked for. The source is
 * cancelled when the caller stops early.
 * @throws What {@link parseGml} throws, after the documents before it. Also an
 * `XmlDataError` when a later document shows that the version is not that of the first, which the
 * option `version` settles, and for a feature with elements like members that are
 * longer than `batchSize`.
 *
 * @example
 * ```ts
 * import { toGeoJson } from "@gml-ts/geojson";
 * import { parseGmlStream } from "@gml-ts/parser";
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 *
 * const response = await fetch("https://example.com/roads.gml");
 * for await (const document of parseGmlStream(response.body ?? [], fastXmlParserAdapter)) {
 *   save(toGeoJson(document).features);
 * }
 * ```
 */
export function parseGmlStream(
  input: XmlInput,
  adapter: XmlAdapter,
  options: ParseGmlStreamOptions = {},
): AsyncGenerator<GmlDocument, void, undefined> {
  let version: GmlVersion | undefined;
  let isSettled = false;
  return readParts(input, adapter, options, (document, part) => {
    if (options.version !== undefined) {
      return readAs(options.version, document, options, part);
    }
    if (version === undefined || !isSettled) {
      const found = detected(document, options);
      if (version !== undefined && contradicts(found, version)) {
        throw new XmlDataError(
          "/",
          `this part is GML ${found.version}, and those before it were read as GML ${version}: give the option version`,
        );
      }
      version ??= found.version;
      isSettled = found.basis === "element";
    }
    return readAs(version, document, options, part);
  });
}
