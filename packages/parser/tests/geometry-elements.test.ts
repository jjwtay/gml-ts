import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as gml32 from "../src/gml32.js";
import {
  buildGml,
  featuresOf,
  type GmlGeometryElement,
  type GmlGeometryProperty,
  type GmlReadReport,
  parseGml,
  type ParseGmlOptions,
} from "../src/index.js";
import { contentOf } from "./content.js";
import { fixtures, readFixture } from "./fixtures.js";

const APP = "urn:app";
const geometryElements = { "{urn:app}HighPoint": "Point", "{urn:app}Line": "Curve" };

const HIGH_POINT =
  '<app:HighPoint gml:id="p" srsName="EPSG:4326"><gml:pos>1 2</gml:pos><app:height uom="M">18</app:height></app:HighPoint>';
const mast = (content: string): string =>
  `<app:Mast xmlns:app="${APP}" xmlns:gml="http://www.opengis.net/gml/3.2" gml:id="m"><app:top>${content}</app:top></app:Mast>`;

function read(xml: string, options: ParseGmlOptions = { geometryElements }) {
  const reports: GmlReadReport[] = [];
  const onReport = (report: GmlReadReport) => reports.push(report);
  const document = parseGml(xml, adapter, { ...options, onReport });
  const [first] = document.content.kind === "Feature" ? document.content.properties : [];
  return { document, reports, first };
}

describe("the option geometryElements", () => {
  it("reads an element of another schema as a geometry, and keeps what it adds", () => {
    const { first, reports } = read(mast(HIGH_POINT));
    expect(first).toEqual({
      kind: "geometry",
      name: "top",
      namespace: APP,
      geometry: { kind: "Point", id: "p", srsName: "EPSG:4326", pos: { value: [1, 2] } },
      element: {
        name: "HighPoint",
        namespace: APP,
        properties: [
          { kind: "text", name: "height", namespace: APP, attributes: { uom: "M" }, text: "18" },
        ],
      },
    });
    expect(reports).toEqual([]);
  });

  it("is not used unless it is given", () => {
    expect(read(mast(HIGH_POINT), {}).first?.kind).toBe("features");
  });

  it("lets buildGml write the element again", () => {
    const xml = mast(HIGH_POINT);
    const { document } = read(xml);
    expect(contentOf(buildGml(document, adapter))).toEqual(contentOf(xml));
  });

  it("reads a document that is one such geometry", () => {
    const xml = HIGH_POINT.replace(
      " ",
      ` xmlns:app="${APP}" xmlns:gml="http://www.opengis.net/gml/3.2" `,
    );
    const { document } = read(xml, { geometryElements, version: "3.2" });
    expect(document.content).toMatchObject({
      kind: "Geometry",
      geometry: { kind: "Point" },
      element: { name: "HighPoint", namespace: APP },
    });
    expect(contentOf(buildGml(document, adapter))).toEqual(contentOf(xml));
  });

  it("reads one inside of a geometry as that of GML, and reports it", () => {
    const { first, reports } = read(
      mast(
        "<gml:MultiCurve><gml:curveMember><app:Line><gml:segments><gml:LineStringSegment><gml:posList>1 2 3 4</gml:posList></gml:LineStringSegment></gml:segments></app:Line></gml:curveMember></gml:MultiCurve>",
      ),
    );
    expect(first).toMatchObject({
      kind: "geometry",
      geometry: { kind: "MultiCurve", curveMember: [{ AbstractCurve: { kind: "Curve" } }] },
    });
    expect(reports).toEqual([
      {
        reason: "replacedElement",
        path: "/Mast/top/MultiCurve/curveMember/Line",
        name: "{urn:app}Line",
        message: "read as a Curve of GML",
      },
    ]);
  });

  it("keeps the attributes and features that the schema adds", () => {
    const xml = mast(
      '<app:HighPoint app:rank="1"><gml:pos>1 2</gml:pos><app:note><app:Note gml:id="n"><app:by>x</app:by></app:Note></app:note></app:HighPoint>',
    );
    const { document, first, reports } = read(xml);
    expect(first).toMatchObject({ element: { attributes: { "{urn:app}rank": "1" } } });
    expect([...featuresOf(document)].map(({ feature }) => feature.name)).toEqual(["Mast", "Note"]);
    expect(reports).toEqual([]);
    expect(contentOf(buildGml(document, adapter))).toEqual(contentOf(xml));
  });

  it("keeps several in one property as XML, as it does with those of GML", () => {
    const xml = mast(HIGH_POINT + HIGH_POINT.replace('"p"', '"q"'));
    const { document, first } = read(xml);
    expect(first?.kind).toBe("xml");
    expect(contentOf(buildGml(document, adapter))).toEqual(contentOf(xml));
  });

  it("does not mind a geometry that the version lacks while no element needs it", () => {
    const xml = `<gml:Point xmlns:gml="http://www.opengis.net/gml"><gml:coordinates>1,2</gml:coordinates></gml:Point>`;
    expect(parseGml(xml, adapter, { geometryElements, version: "2" }).content.kind).toBe(
      "Geometry",
    );
  });

  it("gives the path of what cannot be read", () => {
    const xml = mast("<app:HighPoint><gml:pos>x</gml:pos></app:HighPoint>");
    expect(() => read(xml)).toThrow(/^\/Mast\/top\/HighPoint\/pos/);
    const { first, reports } = read(xml, { geometryElements, errors: "report" });
    expect(reports[0]?.path).toBe("/Mast/top/HighPoint/pos");
    expect(first).toBeDefined();
  });

  it("rejects a geometry that the version does not have", () => {
    const options = { geometryElements: { "{urn:app}HighPoint": "Pont" } };
    expect(() => read(mast(HIGH_POINT), options)).toThrow(
      new TypeError('GML 3.2 has no geometry "Pont"'),
    );
  });

  it("is there at the entry point of a version, with types", () => {
    const { content } = gml32.parseGml(mast(HIGH_POINT), adapter, { geometryElements });
    expect(content).toMatchObject({ properties: [{ element: { name: "HighPoint" } }] });
    expectTypeOf<GmlGeometryProperty<"3.2">["element"]>().toEqualTypeOf<
      GmlGeometryElement<"3.2"> | undefined
    >();
  });
});

describe("AIXM with geometryElements", () => {
  const aixm = Object.fromEntries(
    ["Point", "Curve", "Surface"].flatMap((name) => [
      [`{http://www.aixm.aero/schema/5.1.1}${name}`, name],
      [`{http://www.aixm.aero/schema/5.1.1}Elevated${name}`, name],
    ]),
  );
  const files = fixtures.filter((file) => file.startsWith("aixm/"));

  it.each(files)("has the geometries of %s, with nothing lost", (file) => {
    const xml = readFixture(file);
    const { document, reports } = read(xml, { geometryElements: aixm });
    const kinds = [...featuresOf(document)].flatMap(({ feature }) =>
      feature.properties.flatMap((property) =>
        property.kind === "geometry" ? [property.geometry.kind] : [],
      ),
    );
    expect(kinds).toHaveLength(
      xml.match(/<aixm:(?:Elevated)?(?:Point|Surface)[\s>]/g)?.length ?? 0,
    );
    expect(reports.every(({ reason }) => reason === "replacedElement")).toBe(true);
    const inner = reports.length === 0 ? xml : xml.replaceAll("aixm:Curve", "gml:Curve");
    expect(contentOf(buildGml(document, adapter))).toEqual(contentOf(inner));
  });
});
