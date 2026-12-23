import { CoordinatesError, type GmlDocument, parseGml } from "@gml-ts/parser";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import type { Geometry } from "geojson";
import { describe, expect, it } from "vitest";

import { toGeoJson, type ToGeoJsonOptions, type ToGeoJsonReport } from "../src/index.js";

const GML = "http://www.opengis.net/gml/3.2";
const URN = "urn:ogc:def:crs:EPSG::4326";

const parse = (xml: string): GmlDocument => parseGml(xml, adapter);

/** A road with `content`, in a collection. */
const road = (content: string, bounds = ""): GmlDocument =>
  parse(`<gml:FeatureCollection xmlns:gml="${GML}" xmlns:app="urn:app" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">${bounds}
    <gml:featureMember><app:Road gml:id="r1">${content}</app:Road></gml:featureMember></gml:FeatureCollection>`);

function propertiesOf(content: string, options?: ToGeoJsonOptions) {
  return toGeoJson(road(content), options).features[0]?.properties;
}

/** The GeoJSON of a geometry of GML 3.2, or of `namespace`. */
function geometry(content: string, options?: ToGeoJsonOptions, namespace = GML): Geometry | null {
  const xml = content.replace(/^<gml:\w+/, `$& xmlns:gml="${namespace}"`);
  return toGeoJson(parse(xml), options).features[0]?.geometry ?? null;
}

const SQUARE = "0 0 0 1 1 1 1 0 0 0";
const ring = (positions: string) =>
  `<gml:LinearRing><gml:posList>${positions}</gml:posList></gml:LinearRing>`;
const polygon = (positions: string) =>
  `<gml:Polygon><gml:exterior>${ring(positions)}</gml:exterior></gml:Polygon>`;
const COUNTERCLOCKWISE = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
  [0, 0],
];

const pointIn = (srsName: string, pos = "52.5 13.4") =>
  `<gml:Point srsName="${srsName}"><gml:pos>${pos}</gml:pos></gml:Point>`;

const envelope = (attributes: string, lower: string, upper: string) =>
  `<gml:Envelope${attributes}><gml:lowerCorner>${lower}</gml:lowerCorner><gml:upperCorner>${upper}</gml:upperCorner></gml:Envelope>`;

const tenth = ([x = 0, y = 0]: readonly number[]) => [x / 10, y / 10];

const curve = (segments: string) =>
  `<gml:Curve><gml:segments>${segments}</gml:segments></gml:Curve>`;

const lineOfThree = (attributes: string, inner = "") =>
  `<gml:LineString${attributes}><gml:posList${inner}>1 2 3 4 5 6</gml:posList></gml:LineString>`;

const lineString = (positions: string) =>
  `<gml:LineString><gml:posList>${positions}</gml:posList></gml:LineString>`;

/** The GeoJSON of a line in a collection with `bounds`. */
const lineIn = (bounds: string, line = lineOfThree("")) =>
  toGeoJson(road(`<app:line>${line}</app:line>`, `<gml:boundedBy>${bounds}</gml:boundedBy>`))
    .features[0]?.geometry;

const segment = (positions: string) =>
  `<gml:LineStringSegment><gml:posList>${positions}</gml:posList></gml:LineStringSegment>`;

const member = (content: string) => `<gml:curveMember>${content}</gml:curveMember>`;

const surfaceOf = (patches: string) =>
  `<gml:Surface><gml:patches>${patches}</gml:patches></gml:Surface>`;

describe("the features of toGeoJson", () => {
  it("have the properties of the GML", () => {
    const geojson = toGeoJson(
      road(
        "<app:lanes>2</app:lanes><app:at><gml:Point><gml:pos>1 2</gml:pos></gml:Point></app:at>",
      ),
    );
    expect(geojson).toEqual({
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          id: "r1",
          geometry: { type: "Point", coordinates: [1, 2] },
          properties: { "@type": "Road", lanes: "2" },
        },
      ],
    });
  });

  it("have repeated, empty and nested properties", () => {
    const content = `<app:tag>a</app:tag><app:tag>b</app:tag><app:none xsi:nil="true"/>
      <app:to xlink:href="#x"/><app:owner><app:Person gml:id="p"><app:name>Ann</app:name></app:Person></app:owner>
      <app:size><app:Size><app:w>1</app:w><app:w>2</app:w></app:Size></app:size>`;
    expect(propertiesOf(content)).toEqual({
      "@type": "Road",
      tag: ["a", "b"],
      none: null,
      to: "#x",
      owner: { "@type": "Person", "@id": "p", name: "Ann" },
      size: { Size: { w: ["1", "2"] } },
    });
  });

  it("keep a name of GML apart from one of the schema", () => {
    expect(propertiesOf("<gml:name>a</gml:name><app:name>b</app:name>")).toEqual({
      "@type": "Road",
      "gml:name": "a",
      name: "b",
    });
    expect(propertiesOf("<gml:name>a</gml:name>")).toEqual({ "@type": "Road", name: "a" });
  });

  it("have numbers and booleans when asked for", () => {
    const content = "<app:a>1.5</app:a><app:b>007</app:b><app:c>true</app:c><app:d>x</app:d>";
    expect(propertiesOf(content, { values: "detect", typeName: false })).toEqual({
      a: 1.5,
      b: "007",
      c: true,
      d: "x",
    });
    expect(
      propertiesOf(content, { values: ({ name, text }) => `${name}=${text}`, typeName: "kind" }),
    ).toMatchObject({
      kind: "Road",
      a: "a=1.5",
    });
  });

  it("have the first geometry, or the one that is named", () => {
    const content = ["a", "b"]
      .map(
        (name, x) => `<app:${name}><gml:Point><gml:pos>${x} 0</gml:pos></gml:Point></app:${name}>`,
      )
      .join("");
    const [first] = toGeoJson(road(content)).features;
    expect(first?.geometry).toEqual({ type: "Point", coordinates: [0, 0] });
    expect(first?.properties["b"]).toEqual({ type: "Point", coordinates: [1, 0] });
    const [second] = toGeoJson(road(content), { geometry: "b" }).features;
    expect(second?.geometry).toEqual({ type: "Point", coordinates: [1, 0] });
  });

  it("have no geometry when the GML has none", () => {
    expect(toGeoJson(road("")).features[0]?.geometry).toBeNull();
  });
});

describe("the coordinates of toGeoJson", () => {
  it("have the longitude first", () => {
    expect(geometry(pointIn(URN))).toEqual({ type: "Point", coordinates: [13.4, 52.5] });
    expect(geometry(pointIn("EPSG:4326", "13.4 52.5"))).toEqual({
      type: "Point",
      coordinates: [13.4, 52.5],
    });
    expect(geometry(pointIn(URN, "52.5 13.4 30"))).toEqual({
      type: "Point",
      coordinates: [13.4, 52.5, 30],
    });
    expect(geometry(pointIn("EPSG:4326"), { axisOrder: "yx" })).toEqual({
      type: "Point",
      coordinates: [13.4, 52.5],
    });
  });

  it("use the srsName of the bounds of the feature or the collection", () => {
    const at = "<app:at><gml:Point><gml:pos>52.5 13.4</gml:pos></gml:Point></app:at>";
    const bounds = `<gml:boundedBy><gml:Envelope srsName="${URN}"><gml:lowerCorner>0 0</gml:lowerCorner><gml:upperCorner>1 1</gml:upperCorner></gml:Envelope></gml:boundedBy>`;
    const expected = { type: "Point", coordinates: [13.4, 52.5] };
    expect(toGeoJson(road(at, bounds)).features[0]?.geometry).toEqual(expected);
    expect(toGeoJson(road(bounds + at)).features[0]?.geometry).toEqual(expected);
    expect(toGeoJson(road(at), { srsName: URN }).features[0]?.geometry).toEqual(expected);
  });

  it("use the bounds that a collection of WFS 2.0 has in the namespace of WFS", () => {
    const xml = `<wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="${GML}" xmlns:app="urn:app">
      <wfs:boundedBy>${envelope(` srsName="${URN}"`, "50 8", "51 9")}</wfs:boundedBy>
      <wfs:member><app:Road><app:at><gml:Point><gml:pos>50 8</gml:pos></gml:Point></app:at></app:Road></wfs:member></wfs:FeatureCollection>`;
    expect(toGeoJson(parse(xml)).features[0]?.geometry).toEqual({
      type: "Point",
      coordinates: [8, 50],
    });
  });

  it("need a function for other reference systems", () => {
    const utm = pointIn("urn:ogc:def:crs:EPSG::25832", "500000 5800000");
    expect(() => geometry(utm)).toThrow(/EPSG::25832.*reproject/);
    expect(geometry(utm, { reproject: ([x = 0], name) => [x / 1e5, name?.length ?? 0] })).toEqual({
      type: "Point",
      coordinates: [5, 27],
    });
    expect(geometry(utm, { reproject: false })).toEqual({
      type: "Point",
      coordinates: [500000, 5800000],
    });
  });

  it.each(["urn:ogc:def:crs:EPSG::20004", "urn:example:grid"])(
    "need the order of the axes of %s, which is not known",
    (srsName) => {
      const point = pointIn(srsName, "60 30");
      expect(() => geometry(point, { reproject: tenth })).toThrow(CoordinatesError);
      expect(() => geometry(point, { reproject: tenth })).toThrow(/axisOrder/);
      expect(() => geometry(point, { reproject: false })).toThrow(srsName);
      expect(geometry(point, { reproject: tenth, axisOrder: "yx" })).toEqual({
        type: "Point",
        coordinates: [3, 6],
      });
      expect(geometry(point, { reproject: false, axisOrder: "xy" })).toEqual({
        type: "Point",
        coordinates: [60, 30],
      });
    },
  );

  it("report an order that is not known, and keep the other features", () => {
    const reports: ToGeoJsonReport[] = [];
    const { features } = toGeoJson(
      road(`<app:at>${pointIn("urn:ogc:def:crs:EPSG::20004")}</app:at>`),
      { reproject: false, errors: "report", onReport: (report) => reports.push(report) },
    );
    expect(features).toMatchObject([{ id: "r1", geometry: null }]);
    expect(reports[0]?.error.message).toMatch(/axisOrder/);
  });

  it("are checked when there is no reference system", () => {
    expect(() => geometry("<gml:Point><gml:pos>500000 5800000</gml:pos></gml:Point>")).toThrow(
      CoordinatesError,
    );
  });

  it("can be a little beyond the pole, as programs round them", () => {
    expect(geometry("<gml:Point><gml:pos>-180 90.0001</gml:pos></gml:Point>")).toEqual({
      type: "Point",
      coordinates: [-180, 90.0001],
    });
  });

  it("can be reported in place of an error", () => {
    const reports: ToGeoJsonReport[] = [];
    const document = road(`<app:at>${pointIn("EPSG:25832")}</app:at>`);
    const { features } = toGeoJson(document, {
      errors: "report",
      onReport: (report) => reports.push(report),
    });
    expect(features[0]).toMatchObject({ geometry: null, id: "r1" });
    expect(reports).toMatchObject([{ feature: { name: "Road" }, property: { name: "at" } }]);
    expect(reports[0]?.error).toBeInstanceOf(CoordinatesError);
    expect(() => toGeoJson(document, { errors: "report" })).toThrow(TypeError);
  });
});

describe("the geometries of toGeoJson", () => {
  it("are read from each way to write positions", () => {
    const line = {
      type: "LineString",
      coordinates: [
        [1, 2],
        [3, 4],
      ],
    };
    const old = "http://www.opengis.net/gml";
    expect(geometry("<gml:LineString><gml:posList>1 2 3 4</gml:posList></gml:LineString>")).toEqual(
      line,
    );
    expect(
      geometry(
        "<gml:LineString><gml:pos>1 2</gml:pos><gml:pointProperty><gml:Point><gml:pos>3 4</gml:pos></gml:Point></gml:pointProperty></gml:LineString>",
      ),
    ).toEqual(line);
    expect(
      geometry(
        "<gml:LineString><gml:coordinates>1,2 3,4</gml:coordinates></gml:LineString>",
        {},
        old,
      ),
    ).toEqual(line);
    expect(
      geometry(
        "<gml:LineString><gml:coord><gml:X>1</gml:X><gml:Y>2</gml:Y></gml:coord><gml:coord><gml:X>3</gml:X><gml:Y>4</gml:Y></gml:coord></gml:LineString>",
        {},
        old,
      ),
    ).toEqual(line);
  });

  it("have positions of three numbers where the GML says so", () => {
    const expected = {
      type: "LineString",
      coordinates: [
        [1, 2, 3],
        [4, 5, 6],
      ],
    };
    expect(geometry(lineOfThree(' srsDimension="3"'))).toEqual(expected);
    expect(geometry(lineOfThree("", ' srsDimension="3"'))).toEqual(expected);
  });

  it.each(["urn:ogc:def:crs,crs:EPSG::4326,crs:EPSG::5773", "urn:ogc:def:crs:EPSG::4979"])(
    "have positions of three numbers, with the latitude first, in %s",
    (srsName) => {
      expect(geometry(lineOfThree(` srsName="${srsName}"`))).toEqual({
        type: "LineString",
        coordinates: [
          [2, 1, 3],
          [5, 4, 6],
        ],
      });
    },
  );

  it.each([
    "urn:ogc:def:crs,crs:EPSG::25832,crs:EPSG::5783",
    "urn:ogc:def:crs:EPSG::7415",
    "EPSG:5555",
  ])("have positions of three numbers in %s, a system with a height", (srsName) => {
    const line = lineOfThree(` srsName="${srsName}"`);
    expect(() => geometry(line)).toThrow(/reproject/);
    expect(geometry(line, { reproject: false })).toEqual({
      type: "LineString",
      coordinates: [
        [1, 2, 3],
        [4, 5, 6],
      ],
    });
  });

  describe("with bounds that tell how many numbers a position has", () => {
    const ofThree = {
      type: "LineString",
      coordinates: [
        [1, 2, 3],
        [4, 5, 6],
      ],
    };
    const ofTwo = {
      type: "LineString",
      coordinates: [
        [1, 2],
        [3, 4],
        [5, 6],
      ],
    };
    const high = envelope(' srsName="EPSG:4326" srsDimension="3"', "0 0 0", "9 9 9");

    it("have as many, by the srsDimension or the corners", () => {
      expect(lineIn(high)).toEqual(ofThree);
      expect(lineIn(envelope("", "0 0 0", "9 9 9"))).toEqual(ofThree);
      expect(lineIn(envelope("", "0 0", "9 9"))).toEqual(ofTwo);
    });

    it("have the dimension that is on the geometry", () => {
      expect(lineIn(high, lineOfThree(' srsDimension="2"'))).toEqual(ofTwo);
    });

    it("do not go by bounds in another reference system", () => {
      expect(lineIn(high, lineOfThree(' srsName="CRS:84"'))).toEqual(ofTwo);
      expect(lineIn(high, lineOfThree(' srsName="EPSG:4326"'))).toEqual(ofThree);
    });

    it("do not go by bounds that the numbers do not fit", () => {
      expect(lineIn(envelope("", "0", "9"))).toEqual(ofTwo);
      expect(lineIn(high, lineString("1 2 3 4"))).toMatchObject({
        coordinates: [
          [1, 2],
          [3, 4],
        ],
      });
      expect(lineIn(envelope("", "0 0", "9 9"), lineString("1 2 3 4 5 6 7 8 9"))).toMatchObject({
        coordinates: [
          [1, 2, 3],
          [4, 5, 6],
          [7, 8, 9],
        ],
      });
    });
  });

  it("have rings in the direction of GeoJSON", () => {
    const hole = "0.2 0.2 0.8 0.2 0.8 0.8 0.2 0.2";
    expect(
      geometry(
        `<gml:Polygon><gml:exterior>${ring(SQUARE)}</gml:exterior><gml:interior>${ring(hole)}</gml:interior></gml:Polygon>`,
      ),
    ).toEqual({
      type: "Polygon",
      coordinates: [
        COUNTERCLOCKWISE,
        [
          [0.2, 0.2],
          [0.8, 0.8],
          [0.8, 0.2],
          [0.2, 0.2],
        ],
      ],
    });
  });

  it("are read from GML 2", () => {
    const old = "http://www.opengis.net/gml";
    const square = `<gml:Polygon><gml:outerBoundaryIs><gml:LinearRing><gml:coordinates>0,0 0,1 1,1 1,0 0,0</gml:coordinates></gml:LinearRing></gml:outerBoundaryIs></gml:Polygon>`;
    expect(geometry(square, {}, old)).toEqual({ type: "Polygon", coordinates: [COUNTERCLOCKWISE] });
    expect(
      geometry(
        `<gml:MultiPolygon><gml:polygonMember>${square}</gml:polygonMember></gml:MultiPolygon>`,
        {},
        old,
      ),
    ).toEqual({ type: "MultiPolygon", coordinates: [[COUNTERCLOCKWISE]] });
  });

  it("are collections for collections", () => {
    const point = "<gml:Point><gml:pos>1 2</gml:pos></gml:Point>";
    expect(
      geometry(
        `<gml:MultiPoint><gml:pointMember>${point}</gml:pointMember><gml:pointMembers>${point}</gml:pointMembers></gml:MultiPoint>`,
      ),
    ).toEqual({
      type: "MultiPoint",
      coordinates: [
        [1, 2],
        [1, 2],
      ],
    });
    expect(
      geometry(
        `<gml:MultiSurface><gml:surfaceMember>${polygon(SQUARE)}</gml:surfaceMember></gml:MultiSurface>`,
      ),
    ).toEqual({ type: "MultiPolygon", coordinates: [[COUNTERCLOCKWISE]] });
    expect(
      geometry(
        `<gml:MultiGeometry><gml:geometryMember>${point}</gml:geometryMember></gml:MultiGeometry>`,
      ),
    ).toEqual({
      type: "GeometryCollection",
      geometries: [{ type: "Point", coordinates: [1, 2] }],
    });
  });

  it("join the parts of curves", () => {
    const backwards = `<gml:OrientableCurve orientation="-"><gml:baseCurve><gml:LineString><gml:posList>3 3 2 2</gml:posList></gml:LineString></gml:baseCurve></gml:OrientableCurve>`;
    expect(
      geometry(
        `<gml:CompositeCurve>${member(curve(segment("0 0 1 1") + segment("1 1 2 2")))}${member(backwards)}</gml:CompositeCurve>`,
      ),
    ).toEqual({
      type: "LineString",
      coordinates: [
        [0, 0],
        [1, 1],
        [2, 2],
        [3, 3],
      ],
    });
  });

  it("can be curves of very many positions", () => {
    const positions = Array.from({ length: 200_000 }, (_, index) => `${index % 90} 1`).join(" ");
    const line = geometry(curve(segment(positions)));
    expect(line?.type === "LineString" && line.coordinates.length).toBe(200_000);
  });

  it("have arcs as lines", () => {
    const arc = curve("<gml:Arc><gml:posList>1 0 0 1 -1 0</gml:posList></gml:Arc>");
    const line = geometry(arc, { arcSegments: 8 });
    if (line?.type !== "LineString") {
      throw new Error("expected a LineString");
    }
    expect(line.coordinates).toHaveLength(5);
    expect(line.coordinates[0]).toEqual([1, 0]);
    expect(line.coordinates[2]?.[0]).toBeCloseTo(0);
    expect(line.coordinates[2]?.[1]).toBeCloseTo(1);
    expect(line.coordinates.at(-1)).toEqual([-1, 0]);
    const circle = geometry(
      curve("<gml:Circle><gml:posList>1 0 0 1 -1 0</gml:posList></gml:Circle>"),
      { arcSegments: 8 },
    );
    expect(circle).toMatchObject({ type: "LineString" });
    expect(circle?.type === "LineString" && circle.coordinates).toHaveLength(9);
  });

  it("are polygons for surfaces and solids", () => {
    const patch = `<gml:PolygonPatch><gml:exterior>${ring(SQUARE)}</gml:exterior></gml:PolygonPatch>`;
    expect(geometry(surfaceOf(patch))).toEqual({
      type: "Polygon",
      coordinates: [COUNTERCLOCKWISE],
    });
    expect(geometry(surfaceOf(patch + patch))).toMatchObject({ type: "MultiPolygon" });
    expect(
      geometry(
        `<gml:Solid><gml:exterior><gml:Shell><gml:surfaceMember>${polygon(SQUARE)}</gml:surfaceMember></gml:Shell></gml:exterior></gml:Solid>`,
      ),
    ).toEqual({ type: "MultiPolygon", coordinates: [[COUNTERCLOCKWISE]] });
  });

  it("follow links to other geometries of the document", () => {
    const content = `<app:a>${polygon(SQUARE).replace("<gml:Polygon>", '<gml:Polygon gml:id="s">')}</app:a>
      <app:b><gml:MultiSurface><gml:surfaceMember xlink:href="#s"/></gml:MultiSurface></app:b>`;
    expect(toGeoJson(road(content), { geometry: "b" }).features[0]?.geometry).toEqual({
      type: "MultiPolygon",
      coordinates: [[COUNTERCLOCKWISE]],
    });
    expect(() => toGeoJson(road(content.replace("#s", "#t")))).toThrow(/#t/);
  });

  it("follow links to the surfaces of a building, which have no id", () => {
    const xml = `<bldg:Building xmlns:bldg="urn:bldg" xmlns:gml="${GML}" xmlns:xlink="http://www.w3.org/1999/xlink" gml:id="b">
      <bldg:lod2Solid><gml:Solid><gml:exterior><gml:Shell><gml:surfaceMember xlink:href="#wall"/></gml:Shell></gml:exterior></gml:Solid></bldg:lod2Solid>
      <bldg:boundedBy><bldg:WallSurface><bldg:lod2MultiSurface><gml:MultiSurface><gml:surfaceMember>${polygon(SQUARE).replace("<gml:Polygon>", '<gml:Polygon gml:id="wall">')}</gml:surfaceMember></gml:MultiSurface></bldg:lod2MultiSurface></bldg:WallSurface></bldg:boundedBy>
    </bldg:Building>`;
    const [building] = toGeoJson(parse(xml)).features;
    const walls = { type: "MultiPolygon", coordinates: [[COUNTERCLOCKWISE]] };
    expect(building?.geometry).toEqual(walls);
    expect(building?.properties["boundedBy"]).toMatchObject({ lod2MultiSurface: walls });
  });

  it("throw for what GeoJSON has nothing for", () => {
    expect(() =>
      geometry(
        '<gml:Curve><gml:segments><gml:CircleByCenterPoint numArc="1"><gml:pos>0 0</gml:pos><gml:radius uom="m">1</gml:radius></gml:CircleByCenterPoint></gml:segments></gml:Curve>',
      ),
    ).toThrow(/CircleByCenterPoint/);
    expect(() => geometry(polygon("0 0 1 1"))).toThrow(CoordinatesError);
  });
});

const slice = (content: string) =>
  `<app:timeSlice><app:RoadTimeSlice gml:id="s1"><app:status>open</app:status>${content}</app:RoadTimeSlice></app:timeSlice>`;

const high = (name: string) =>
  `<app:${name}><app:High srsName="${URN}"><gml:pos>52.5 13.4</gml:pos><app:height uom="M">18</app:height></app:High></app:${name}>`;

describe("the geometry of toGeoJson", () => {
  const point = `<app:at>${pointIn(URN)}</app:at>`;
  const nested = { geometrySearch: "nested" } as const;
  const BERLIN = { type: "Point", coordinates: [13.4, 52.5] };

  it("can be in a feature in a property, when asked for", () => {
    const [own] = toGeoJson(road(slice(point))).features;
    expect(own).toMatchObject({ geometry: null, properties: { timeSlice: { at: BERLIN } } });
    const [found] = toGeoJson(road(slice(point)), nested).features;
    expect(found?.geometry).toEqual(BERLIN);
    expect(found?.properties["timeSlice"]).toEqual({
      "@id": "s1",
      "@type": "RoadTimeSlice",
      status: "open",
    });
  });

  it("is that of the feature itself when it has one, and else the first", () => {
    const other = `<app:mid>${pointIn(URN, "1 2")}</app:mid>`;
    expect(toGeoJson(road(slice(point) + other), nested).features[0]?.geometry).toEqual({
      type: "Point",
      coordinates: [2, 1],
    });
    expect(toGeoJson(road(slice(point) + slice(other)), nested).features[0]?.geometry).toEqual(
      BERLIN,
    );
    const named = { ...nested, geometry: "mid" };
    expect(toGeoJson(road(slice(point) + slice(other)), named).features[0]?.geometry).toEqual({
      type: "Point",
      coordinates: [2, 1],
    });
  });

  it("uses the bounds of the features that it is in", () => {
    const bounds = `<gml:boundedBy>${envelope(` srsName="${URN}"`, "50 10", "55 15")}</gml:boundedBy>`;
    const at = "<app:at><gml:Point><gml:pos>52.5 13.4</gml:pos></gml:Point></app:at>";
    const inner = `<app:part><app:Part gml:id="x">${at}</app:Part></app:part>`;
    const [feature] = toGeoJson(road(slice(bounds + inner)), nested).features;
    expect(feature?.geometry).toEqual(BERLIN);
    expect(propertiesOf(slice(bounds + inner))).toMatchObject({
      timeSlice: { part: { at: BERLIN } },
    });
  });

  it("leaves what another schema adds to it in the properties", () => {
    const xml = `<app:Road xmlns:app="urn:app" xmlns:gml="${GML}" gml:id="r">${high("at")}${high("mid")}</app:Road>`;
    const geometryElements = { "{urn:app}High": "Point" };
    const [feature] = toGeoJson(parseGml(xml, adapter, { geometryElements })).features;
    expect(feature?.geometry).toEqual(BERLIN);
    expect(feature?.properties).toEqual({
      "@type": "Road",
      at: { height: "18" },
      mid: { geometry: BERLIN, height: "18" },
    });
    const alone = high("at")
      .replace(/^<app:at><app:High/, `$& xmlns:app="urn:app" xmlns:gml="${GML}"`)
      .replace("</app:at>", "")
      .replace("<app:at>", "");
    const document = parseGml(alone, adapter, { geometryElements, version: "3.2" });
    expect(toGeoJson(document).features).toEqual([
      { type: "Feature", geometry: BERLIN, properties: { height: "18" } },
    ]);
  });
});
