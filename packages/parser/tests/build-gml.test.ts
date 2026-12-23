import { readdirSync, readFileSync } from "node:fs";

import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import * as gml32 from "../src/gml32.js";
import { buildGml, type Gml32Document, type GmlReadReport, parseGml } from "../src/index.js";
import { contentOf } from "./content.js";
import { BOUNDED_WFS_20, GEOMETRY_31, ROAD_2, ROADS_32 } from "./documents.js";

const FIXTURES = new URL("./fixtures/openlayers/", import.meta.url);
const files = readdirSync(FIXTURES).filter((file) => file.endsWith(".xml"));

const feature = (name: string, namespace: string): Gml32Document => ({
  version: "3.2",
  content: { kind: "Feature", name, namespace, id: "a", properties: [] },
});

describe("buildGml", () => {
  it.each([
    ["GML 3.2", ROADS_32],
    ["WFS 2.0 with bounds", BOUNDED_WFS_20],
    ["GML 2", ROAD_2],
    ["a geometry", GEOMETRY_31],
  ])("writes what parseGml read of %s", (_, xml) => {
    const document = parseGml(xml, adapter);
    const built = buildGml(document, adapter);
    expect(parseGml(built, adapter)).toEqual(document);
    expect(buildGml(parseGml(built, adapter), adapter)).toBe(built);
  });

  it.each(files)("keeps the OpenLayers file %s, with nothing lost", (file) => {
    const reports: GmlReadReport[] = [];
    const xml = readFileSync(new URL(file, FIXTURES), "utf8");
    const document = parseGml(xml, adapter, { onReport: (report) => reports.push(report) });
    // One file misspells an attribute.
    expect(reports.filter(({ name }) => name !== "srsDimensions")).toEqual([]);
    expect(parseGml(buildGml(document, adapter), adapter)).toEqual(document);
    // GML 3 has gml:id in place of the fid of GML 2.
    const source = document.version === "2" ? xml : xml.replaceAll(" fid=", " gml:id=");
    const expected = contentOf(source).filter((part) => !part.includes("srsDimensions="));
    expect(contentOf(buildGml(document, adapter))).toEqual(expected);
  });

  it("keeps bounds that are nil", () => {
    const xml =
      '<app:Road xmlns:app="urn:app" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" gml:id="a"><gml:boundedBy xsi:nil="true"/></app:Road>';
    expect(contentOf(buildGml(parseGml(xml, adapter), adapter))).toEqual(contentOf(xml));
  });

  it("writes the bounds of a WFS 2.0 collection in the namespace of WFS", () => {
    const built = buildGml(parseGml(BOUNDED_WFS_20, adapter), adapter);
    expect(contentOf(built)).toEqual(contentOf(BOUNDED_WFS_20));
    expect(built).toContain("<wfs:boundedBy><gml:Envelope ");
  });

  it("declares each namespace once, at the root", () => {
    const built = buildGml(parseGml(ROADS_32, adapter), adapter);
    expect(built.match(/xmlns:gml=/g)).toHaveLength(1);
    expect(built).not.toContain("xmlns:gmd=");
    expect(built).toContain("<app:Road gml:id=");
  });

  it("writes a feature written as an object", () => {
    expect(buildGml(feature("Road", "urn:app"), adapter)).toBe(
      '<ns1:Road xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:ns1="urn:app" gml:id="a"/>',
    );
    const named = { ...feature("Road", "urn:app"), namespaces: { app: "urn:app" } };
    expect(buildGml(named, adapter)).toContain("<app:Road ");
  });

  it("writes GML elements without a prefix, or with another", () => {
    const document = parseGml(ROADS_32, adapter);
    for (const prefix of ["", "g"]) {
      const built = buildGml(document, adapter, { prefix });
      expect(built).toContain(prefix === "" ? "<LineString " : "<g:LineString ");
      expect(parseGml(built, adapter).content).toEqual(document.content);
    }
  });

  it("rejects names and prefixes that XML does not have", () => {
    expect(() => buildGml(feature("a b", ""), adapter)).toThrow(TypeError);
    expect(() => buildGml(feature("a", ""), adapter, { prefix: "1" })).toThrow(TypeError);
    expect(() => buildGml(feature("a", ""), adapter, { prefix: "xlink" })).toThrow(TypeError);
    expect(() => buildGml(feature("a", ""), adapter, { prefix: "" })).toThrow(/no namespace/);
  });

  it("writes one version at its entry point", () => {
    const document = feature("Road", "urn:app");
    expect(gml32.buildGml(document, adapter)).toBe(buildGml(document, adapter));
  });
});
