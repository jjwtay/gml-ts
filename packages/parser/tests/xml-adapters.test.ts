import { readdirSync, readFileSync } from "node:fs";

import { DOMParser, onErrorStopParsing } from "@xmldom/xmldom";
import { createDomParserAdapter } from "@xmlez/adapter-domparser";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { buildGml, parseGml } from "../src/index.js";

/** Stops at errors, as the `DOMParser` of a browser does. */
class StrictDOMParser extends DOMParser {
  constructor() {
    super({ onError: onErrorStopParsing });
  }
}

const domAdapter = createDomParserAdapter({ DOMParser: StrictDOMParser });
const FIXTURES = new URL("./fixtures/openlayers/", import.meta.url);
const files = readdirSync(FIXTURES).filter((file) => file.endsWith(".xml"));

// The README says that the adapters can be used in place of each other.
describe.each(files)("%s with a DOMParser", (file) => {
  // XML reads a line break in an attribute as a space, and fast-xml-parser keeps it.
  const xml = readFileSync(new URL(file, FIXTURES), "utf8").replaceAll(/[\t\r\n]/g, " ");
  const document = parseGml(xml, fastXmlParserAdapter);

  it("is parsed to the same document as with fast-xml-parser", () => {
    expect(parseGml(xml, domAdapter)).toStrictEqual(document);
  });

  it("is built to the same GML", () => {
    expect(buildGml(document, domAdapter)).toBe(buildGml(document, fastXmlParserAdapter));
  });
});
