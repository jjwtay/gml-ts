import { DOMParser, onErrorStopParsing } from "@xmldom/xmldom";
import { createDomParserAdapter } from "@xmlez/adapter-domparser";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { buildGml, parseGml } from "../src/index.js";
import { fixtures, readFixture } from "./fixtures.js";

/** Stops at errors, as the `DOMParser` of a browser does. */
class StrictDOMParser extends DOMParser {
  constructor() {
    super({ onError: onErrorStopParsing });
  }
}

const domAdapter = createDomParserAdapter({ DOMParser: StrictDOMParser });

// The README says that the adapters can be used in place of each other.
describe.each(fixtures)("%s with a DOMParser", (file) => {
  // XML reads a line break in an attribute as a space, and fast-xml-parser keeps it.
  const xml = readFixture(file).replaceAll(/[\t\r\n]/g, " ");
  const document = parseGml(xml, fastXmlParserAdapter);

  it("is parsed to the same document as with fast-xml-parser", () => {
    expect(parseGml(xml, domAdapter)).toStrictEqual(document);
  });

  it("is built to the same GML", () => {
    expect(buildGml(document, domAdapter)).toBe(buildGml(document, fastXmlParserAdapter));
  });
});
