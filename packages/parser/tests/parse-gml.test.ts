import { XmlDataError } from "@xmlez/adapter";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as gml31 from "../src/gml31.js";
import {
  type Gml32Document,
  type GmlDocument,
  type GmlReadReport,
  parseGml,
  strictReadOptions,
} from "../src/index.js";
import { BOUNDED_WFS_20, GEOMETRY_31, ROAD_2, ROADS_32 } from "./documents.js";

const APP = "urn:app";
const GML32 = "http://www.opengis.net/gml/3.2";

function reported(xml: string, errors: "throw" | "report" = "report") {
  const reports: GmlReadReport[] = [];
  const document = parseGml(xml, adapter, { errors, onReport: (report) => reports.push(report) });
  return { document, reports };
}

const road = (content: string, attributes = "") =>
  `<app:Road xmlns:app="${APP}" xmlns:gml="${GML32}" ${attributes}>${content}</app:Road>`;

const line = (positions: string) =>
  road(`<app:line><gml:LineString gml:id="l">${positions}</gml:LineString></app:line>`);
const pointProperty = (position: string) =>
  `<gml:pointProperty><gml:Point gml:id="p"><gml:pos>${position}</gml:pos></gml:Point></gml:pointProperty>`;

/** What a road has when `content` is in a property of it. */
const inside = (content: string) => {
  const { content: read } = parseGml(road(`<app:part>${content}</app:part>`), adapter);
  return read.kind === "Feature" ? read.properties[0] : undefined;
};

describe("parseGml", () => {
  it("reads the features of an application schema", () => {
    const { version, content } = parseGml(ROADS_32, adapter);
    expect(version).toBe("3.2");
    expect(content).toMatchObject({
      kind: "FeatureCollection",
      name: "FeatureCollection",
      namespace: "http://www.opengis.net/wfs/2.0",
      attributes: { numberMatched: "2", numberReturned: "2" },
      members: [
        {
          kind: "Feature",
          name: "Road",
          namespace: APP,
          id: "r1",
          boundedBy: { Envelope: { srsName: "EPSG:4326" } },
          properties: [
            { kind: "text", name: "name", namespace: GML32, text: "Main" },
            { kind: "text", name: "lanes", namespace: APP, text: "2", attributes: { uom: "1" } },
            {
              kind: "geometry",
              name: "line",
              geometry: { kind: "LineString", posList: { value: [1, 2, 3, 4] } },
            },
            {
              kind: "features",
              name: "owner",
              features: [{ name: "Person", id: "p1", properties: [{ text: "Ann" }] }],
            },
            { kind: "xml", name: "details" },
          ],
        },
        { kind: "FeatureReference", href: "http://example.com/r2" },
      ],
    });
  });

  it("reads GML 2, with the fid of a feature as its id", () => {
    expect(parseGml(ROAD_2, adapter)).toMatchObject({
      version: "2",
      content: {
        boundedBy: { Box: { coordinates: { value: "0,0 1,1" } } },
        members: [{ id: "r1", properties: [{ geometry: { kind: "Point" } }] }],
      },
    });
  });

  it("reads a document that is one geometry", () => {
    expect(parseGml(GEOMETRY_31, adapter)).toMatchObject({
      version: "3.1",
      content: { kind: "Geometry", geometry: { kind: "Point", pos: { value: [1, 2] } } },
    });
  });

  it("reads several features in one gml:featureMembers", () => {
    const xml = `<gml:FeatureCollection xmlns:gml="${GML32}" gml:id="c"><gml:featureMembers><A gml:id="a"/><B gml:id="b"/></gml:featureMembers></gml:FeatureCollection>`;
    expect(parseGml(xml, adapter).content).toMatchObject({
      id: "c",
      members: [
        { name: "A", namespace: "" },
        { name: "B", id: "b" },
      ],
    });
  });

  it("reads the bounds that a collection of WFS 2.0 has in the namespace of WFS", () => {
    const { content } = parseGml(BOUNDED_WFS_20, adapter);
    expect(content).toMatchObject({
      kind: "FeatureCollection",
      boundedBy: { kind: "boundedBy", Envelope: { srsName: "urn:ogc:def:crs:EPSG::4326" } },
    });
    expect(content).not.toHaveProperty("properties");
  });

  it("reports what it cannot read of the bounds of WFS 2.0, and keeps the rest", () => {
    const { document, reports } = reported(BOUNDED_WFS_20.replace("50 8", "50 x"));
    expect(document.content).toMatchObject({
      boundedBy: { Envelope: { upperCorner: { value: [51, 9] } } },
    });
    expect(reports[0]).toMatchObject({ reason: "invalid" });
    expect(reports[0]?.path).toMatch(/^\/FeatureCollection\/boundedBy\/Envelope/);
  });

  it("reads the members of a CityGML model", () => {
    const xml = `<c:CityModel xmlns:c="http://www.opengis.net/citygml/2.0" xmlns:gml="http://www.opengis.net/gml"><c:cityObjectMember><c:Building gml:id="b"/></c:cityObjectMember></c:CityModel>`;
    expect(parseGml(xml, adapter).content).toMatchObject({
      kind: "FeatureCollection",
      name: "CityModel",
      members: [{ name: "Building", id: "b" }],
    });
  });

  it("reads an element with a geometry in it as a feature, also without an id", () => {
    const wall =
      "<app:Wall><app:shape><gml:Point><gml:pos>1 2</gml:pos></gml:Point></app:shape></app:Wall>";
    expect(inside(wall)).toMatchObject({
      kind: "features",
      features: [{ name: "Wall", properties: [{ kind: "geometry", geometry: { kind: "Point" } }] }],
    });
    expect(inside(`<app:Room><app:side>${wall}</app:side></app:Room>`)).toMatchObject({
      kind: "features",
      features: [
        { name: "Room", properties: [{ kind: "features", features: [{ name: "Wall" }] }] },
      ],
    });
    expect(inside(`<app:Room>text<app:side>${wall}</app:side></app:Room>`)).toMatchObject({
      kind: "xml",
    });
  });

  it("reads a geometry whose gml prefix is not declared, as databases write it", () => {
    const xml = "<gml:Point><gml:pos>1 2</gml:pos></gml:Point>";
    expect(parseGml(xml, adapter)).toMatchObject({ version: "3.1", content: { kind: "Geometry" } });
    expect(parseGml(xml, adapter, { read: strictReadOptions }).content.kind).toBe("Feature");
  });

  it("does not need the srsName that the schema of GML 2 has for collections", () => {
    const xml =
      '<gml:MultiPoint xmlns:gml="http://www.opengis.net/gml"><gml:pointMember><gml:Point><gml:coordinates>1,2</gml:coordinates></gml:Point></gml:pointMember></gml:MultiPoint>';
    expect(parseGml(xml, adapter)).toMatchObject({ version: "2", content: { kind: "Geometry" } });
  });

  it("reads as another version when told to", () => {
    const { version, content } = parseGml(GEOMETRY_31, adapter, { version: "3.2" });
    expect(version).toBe("3.2");
    expect(content).toMatchObject({ kind: "Geometry", geometry: { kind: "Point" } });
  });

  it("throws with the whole path of what cannot be read", () => {
    const xml = road("<app:at><gml:Point><gml:pos>1 x</gml:pos></gml:Point></app:at>");
    expect(() => parseGml(xml, adapter)).toThrow(XmlDataError);
    expect(() => parseGml(xml, adapter)).toThrow(/\/Road\/at\/Point\/pos/);
  });

  it("counts only the elements with the same name in a path", () => {
    const pos = "<gml:pos>1 2</gml:pos>";
    const few = reported(line(pos + pos + pointProperty("x")));
    expect(few.reports[0]?.path).toBe("/Road/line/LineString/pointProperty[0]/Point/pos");
    const many = reported(line(pos.repeat(9) + pointProperty("1 2") + pos + pointProperty("x")));
    expect(many.reports[0]?.path).toBe("/Road/line/LineString/pointProperty[1]/Point/pos");
  });

  it("goes on after an error with errors: report", () => {
    const xml = road(
      "<app:a>1</app:a><app:at><gml:Point><gml:pos>1 x</gml:pos></gml:Point></app:at>",
    );
    const { document, reports } = reported(xml);
    expect(document.content).toMatchObject({ properties: [{ text: "1" }, { name: "at" }] });
    expect(reports).toMatchObject([{ reason: "invalid", path: "/Road/at/Point/pos" }]);
  });

  it("keeps as XML what is required and cannot be read", () => {
    const { document, reports } = reported(
      road("<app:at><gml:Curve><gml:name>c</gml:name></gml:Curve></app:at>"),
    );
    expect(document.content).toMatchObject({ properties: [{ kind: "xml", name: "at" }] });
    expect(reports).toMatchObject([{ reason: "invalid" }]);
    expect(reports[0]?.path).toMatch(/^\/Road\/at\/Curve/);
  });

  it("reports what it leaves out", () => {
    const xml = road("lost<app:at><gml:Point><gml:pos>1 2</gml:pos><gml:q/></gml:Point></app:at>");
    expect(reported(xml, "throw").reports).toMatchObject([
      { reason: "unknownText", path: "/Road" },
      { reason: "unknownElement", path: "/Road/at/Point/q" },
    ]);
  });

  it("needs onReport for errors: report", () => {
    expect(() => parseGml(ROADS_32, adapter, { errors: "report" })).toThrow(TypeError);
  });

  it("has types that follow the version", () => {
    const document: GmlDocument = parseGml(ROADS_32, adapter);
    if (document.version === "3.2") {
      expectTypeOf(document).toEqualTypeOf<Gml32Document>();
    }
    expectTypeOf(gml31.parseGml).returns.toHaveProperty("version").toEqualTypeOf<"3.1">();
  });

  it("reads one version at its entry point", () => {
    expect(gml31.parseGml(GEOMETRY_31, adapter)).toEqual(parseGml(GEOMETRY_31, adapter));
  });
});
