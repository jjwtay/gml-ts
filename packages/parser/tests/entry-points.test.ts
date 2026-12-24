import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as gml2 from "../src/gml2.js";
import * as gml31 from "../src/gml31.js";
import * as gml32 from "../src/gml32.js";
import type { GmlVersion } from "../src/index.js";

const metadata = (namespace: string) =>
  `<gml:GenericMetaData xmlns:gml="${namespace}">a<b/>c</gml:GenericMetaData>`;

describe("the entry point of each version", () => {
  it("parses and builds GML 2", () => {
    const xml =
      '<gml:Point xmlns:gml="http://www.opengis.net/gml" srsName="EPSG:4326"><gml:coordinates>1,2</gml:coordinates></gml:Point>';
    const point = gml2.parsePoint(xml, fastXmlParserAdapter);
    expect(point).toEqual({
      kind: "Point",
      srsName: "EPSG:4326",
      coordinates: { value: "1,2" },
    });
    const built = gml2.buildPoint(point, fastXmlParserAdapter);
    expect(gml2.parsePoint(built, fastXmlParserAdapter)).toEqual(point);
  });

  it("parses and builds GML 3.1", () => {
    const xml =
      '<gml:Point xmlns:gml="http://www.opengis.net/gml"><gml:pos>52.5 13.4</gml:pos></gml:Point>';
    const point = gml31.parsePoint(xml, fastXmlParserAdapter);
    expect(point).toEqual({ kind: "Point", pos: { value: [52.5, 13.4] } });
    const built = gml31.buildPoint(point, fastXmlParserAdapter);
    expect(gml31.parsePoint(built, fastXmlParserAdapter)).toEqual(point);
  });

  it("parses and builds GML 3.2", () => {
    const xml =
      '<gml:Point xmlns:gml="http://www.opengis.net/gml/3.2" gml:id="p1"><gml:pos>52.5 13.4</gml:pos></gml:Point>';
    const point = gml32.parsePoint(xml, fastXmlParserAdapter);
    expect(point).toEqual({ kind: "Point", id: "p1", pos: { value: [52.5, 13.4] } });
    const built = gml32.buildPoint(point, fastXmlParserAdapter);
    expect(gml32.parsePoint(built, fastXmlParserAdapter)).toEqual(point);
  });

  it("keeps the text of generic metadata in its place", () => {
    const in32 = metadata("http://www.opengis.net/gml/3.2");
    const parsed32 = gml32.parseGenericMetaData(in32, fastXmlParserAdapter);
    expect(gml32.buildGenericMetaData(parsed32, fastXmlParserAdapter)).toContain(">a<b/>c</");
    const in31 = metadata("http://www.opengis.net/gml");
    const parsed31 = gml31.parseGenericMetaData(in31, fastXmlParserAdapter);
    expect(parsed31.content).toHaveLength(3);
    expect(parsed31).not.toHaveProperty("value");
    expect(gml31.buildGenericMetaData(parsed31, fastXmlParserAdapter)).toContain(">a<b/>c</");
  });

  it("does not read an element in the namespace of another version", () => {
    const xml = '<gml:Point xmlns:gml="http://www.opengis.net/gml" gml:id="p1"/>';
    expect(() => gml32.parsePoint(xml, fastXmlParserAdapter)).toThrow(/Point/);
  });
});

describe("GmlVersion", () => {
  it("names the three versions", () => {
    expectTypeOf<GmlVersion>().toEqualTypeOf<"2" | "3.1" | "3.2">();
  });
});
