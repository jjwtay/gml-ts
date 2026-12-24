import { CoordinatesError, parseGml } from "@gml-ts/parser";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import type { Position } from "geojson";
import { describe, expect, it } from "vitest";

import { toGeoJson, type ToGeoJsonOptions } from "../src/index.js";

const LATITUDE_FIRST = "urn:ogc:def:crs:EPSG::4326";
const LONGITUDE_FIRST = "urn:ogc:def:crs:OGC:1.3:CRS84";

interface Arc {
  readonly center?: string;
  readonly radius?: string;
  readonly uom?: string;
  /** The start and the end. Without them it is a circle. */
  readonly angles?: readonly [number, number];
  readonly angleUom?: string;
}

function segment({ center = "50 10", radius = "10", uom = "km", angles, angleUom = "deg" }: Arc) {
  const name = angles === undefined ? "CircleByCenterPoint" : "ArcByCenterPoint";
  const position = center.startsWith("<") ? center : `<gml:pos>${center}</gml:pos>`;
  const [start, end] = angles ?? [];
  const bearings =
    angles === undefined
      ? ""
      : `<gml:startAngle uom="${angleUom}">${start}</gml:startAngle><gml:endAngle uom="${angleUom}">${end}</gml:endAngle>`;
  return `<gml:${name} numArc="1">${position}<gml:radius uom="${uom}">${radius}</gml:radius>${bearings}</gml:${name}>`;
}

const curve = (segments: string, srsName?: string, namespace = "/3.2") =>
  `<gml:Curve xmlns:gml="http://www.opengis.net/gml${namespace}" xmlns:xlink="http://www.w3.org/1999/xlink"${srsName === undefined ? "" : ` srsName="${srsName}"`}><gml:segments>${segments}</gml:segments></gml:Curve>`;

const geometryOf = (xml: string, options?: ToGeoJsonOptions) =>
  toGeoJson(parseGml(xml, adapter), options).features[0]?.geometry;

function lineOf(xml: string, options?: ToGeoJsonOptions): Position[] {
  const geometry = geometryOf(xml, options);
  if (geometry?.type !== "LineString") {
    throw new Error(`expected a LineString, got ${geometry?.type}`);
  }
  return geometry.coordinates;
}

const arc = (options: Arc, srsName = LATITUDE_FIRST, more?: ToGeoJsonOptions) =>
  lineOf(curve(segment(options), srsName), more);

const toOnePlace = (): Position => [10, 50];

/** Metres between two positions that are close to each other. */
function metres([x = 0, y = 0]: Position, [toX = 0, toY = 0]: Position): number {
  const east = (toX - x) * 111_320 * Math.cos((y * Math.PI) / 180);
  return Math.hypot(east, (toY - y) * 111_132);
}

function expectClose(actual: readonly Position[], expected: readonly Position[], within = 0.01) {
  expect(actual).toHaveLength(expected.length);
  for (const [index, position] of expected.entries()) {
    expect(metres(actual[index] ?? [], position)).toBeLessThan(within);
  }
}

const dms = (degrees: number, minutes: number, seconds: number) =>
  degrees + minutes / 60 + seconds / 3600;

describe("arcs given by their center", () => {
  it("go where a surveyed line goes: Flinders Peak to Buninyong, of Geoscience Australia", () => {
    const bearing = dms(306, 52, 5.37);
    const [start] = arc({
      center: `${-dms(37, 57, 3.7203)} ${dms(144, 25, 29.5244)}`,
      radius: "54972.271",
      uom: "m",
      angles: [bearing, bearing + 10],
    });
    expectClose([start ?? []], [[dms(143, 55, 35.3839), -dms(37, 39, 10.1561)]], 0.002);
  });

  it("go clockwise from the north with the latitude first: the example of EUROCONTROL", () => {
    const a: Position = [-dms(1, 3, 41), dms(45, 7, 24)];
    const b: Position = [-dms(0, 11, 15), dms(44, 47, 2)];
    const line = arc({
      center: "44.82694444445 -0.72111111111",
      radius: "23.0",
      uom: "[nmi_i]",
      angles: [-39.056642, 96.278174],
    });
    // The published radius is rounded, by about 0.25% of 23 NM.
    expect(metres(line[0] ?? [], a)).toBeLessThan(120);
    expect(metres(line.at(-1) ?? [], b)).toBeLessThan(120);
    // By the north, and not by the south.
    expect(Math.max(...line.map(([, y = 0]) => y))).toBeGreaterThan(45.2);
    expect(Math.min(...line.map(([, y = 0]) => y))).toBeGreaterThan(44.78);
  });

  it("go counterclockwise from the east with the longitude first: a test of GDAL", () => {
    const line = arc(
      { center: "-80.47 33.98", radius: "23", uom: "NM", angles: [295, 249] },
      LONGITUDE_FIRST,
      { arcSegments: 90 },
    );
    // GDAL has the points on a sphere, here for 291, 271 and 251 degrees.
    const between = [291, 271, 251].map((angle) => {
      const [position = []] = arc(
        { center: "-80.47 33.98", radius: "23", uom: "NM", angles: [angle, angle - 1] },
        LONGITUDE_FIRST,
      );
      return position;
    });
    const gdal = [
      [-80.305028054229538, 33.622017309598967],
      [-80.461968286017793, 33.596724788982847],
      [-80.619864849221443, 33.617460275496377],
    ];
    expectClose(between, gdal, 250);
    const longitudes = line.map(([x = 0]) => x);
    expect(longitudes).toEqual(longitudes.toSorted((x, y) => y - x));
  });

  it("are the same in either order of the axes", () => {
    const expected = arc({ angles: [30, 120] });
    const options: Arc = { center: "10 50", angles: [60, -30] };
    expectClose(arc(options, LONGITUDE_FIRST), expected);
    expectClose(arc(options, "EPSG:4326"), expected);
    expectClose(arc(options, LATITUDE_FIRST, { axisOrder: "xy" }), expected);
    expectClose(lineOf(curve(segment(options))), expected);
  });

  it("go backwards when the start angle is the larger one", () => {
    expectClose(arc({ angles: [120, 30] }), arc({ angles: [30, 120] }).toReversed());
    expectClose(arc({ angles: [390, 480] }), arc({ angles: [30, 120] }));
  });

  it("have as many lines as arcSegments says", () => {
    expect(arc({ angles: [0, 90] })).toHaveLength(17);
    expect(arc({ angles: [0, 90] }, LATITUDE_FIRST, { arcSegments: 8 })).toHaveLength(3);
    expect(arc({})).toHaveLength(65);
    expect(arc({}, LATITUDE_FIRST, { arcSegments: 1 })).toHaveLength(4);
  });

  it("are closed for circles, and for angles of a whole turn", () => {
    const circle = arc({});
    expect(circle.at(-1)).toEqual(circle[0]);
    expectClose(arc({ angles: [0, 360] }), circle);
    expectClose(arc({ angles: [0, 0] }), circle);
    expect(arc({ angles: [0, 360] }).at(-1)).toEqual(circle[0]);
  });

  it.each([
    ["m", "1852"],
    ["km", "1.852"],
    ["KM", "1.852"],
    ["nm", "1"],
    ["NM", "1"],
    ["[nmi_i]", "1"],
    ["mi", "1.150779448023543"],
    ["[mi_i]", "1.150779448023543"],
    ["ft", "6076.115485564304"],
    ["[ft_i]", "6076.115485564304"],
  ])("can have a radius in %s", (uom, radius) => {
    expectClose(arc({ uom, radius }), arc({ uom: "m", radius: "1852" }));
  });

  it("can have angles in radians", () => {
    expectClose(
      arc({ angles: [0, Math.PI / 2], angleUom: "rad" }),
      arc({ angles: [0, 90], angleUom: "deg" }),
    );
  });

  it("can have the center as a point, also of a link, and as a list", () => {
    const point = '<gml:Point gml:id="p"><gml:pos>50 10</gml:pos></gml:Point>';
    const inside = `<gml:pointProperty>${point}</gml:pointProperty>`;
    expectClose(arc({ center: inside }), arc({}));
    expectClose(arc({ center: "<gml:posList>50 10</gml:posList>" }), arc({}));
    const linked = lineOf(
      curve(
        segment({ center: inside, angles: [0, 90] }) +
          segment({ center: '<gml:pointProperty xlink:href="#p"/>', angles: [90, 360] }),
        LATITUDE_FIRST,
      ),
    );
    expect(linked).toHaveLength(65);
  });

  it("keep the height of the center", () => {
    const line = arc({ center: "50 10 300" }, "urn:ogc:def:crs:EPSG::4979");
    expect(line.every(([, , z]) => z === 300)).toBe(true);
  });

  it("are read in GML 3.1", () => {
    expectClose(
      lineOf(curve(segment({ angles: [0, 90] }), LATITUDE_FIRST, "")),
      arc({ angles: [0, 90] }),
    );
  });

  it("are the rings of polygons", () => {
    const xml = `<gml:Polygon xmlns:gml="http://www.opengis.net/gml/3.2" srsName="${LATITUDE_FIRST}"><gml:exterior><gml:Ring><gml:curveMember>${curve(segment({}))}</gml:curveMember></gml:Ring></gml:exterior></gml:Polygon>`;
    const polygon = geometryOf(xml);
    expect(polygon?.type === "Polygon" && polygon.coordinates[0]).toHaveLength(65);
  });

  it("keep both positions where the next line does not begin at the end", () => {
    const next =
      "<gml:LineStringSegment><gml:posList>50 10.2 50 10.3</gml:posList></gml:LineStringSegment>";
    const line = lineOf(curve(segment({ angles: [0, 90] }) + next, LATITUDE_FIRST));
    expect(line).toHaveLength(19);
    expectClose(line.slice(0, 17), arc({ angles: [0, 90] }));
    expect(line.slice(17)).toEqual([
      [10.2, 50],
      [10.3, 50],
    ]);
  });

  it("go on without a jump at 180 degrees", () => {
    const longitudes = arc({ center: "0 179.95" }).map(([x = 0]) => x);
    expect(Math.min(...longitudes)).toBeCloseTo(179.86, 2);
    expect(Math.max(...longitudes)).toBeCloseTo(180.04, 2);
  });

  it("are given to reproject, and stay as they are without it", () => {
    const names = new Set<string | undefined>();
    const moved = arc({}, LATITUDE_FIRST, {
      reproject: ([x = 0, y = 0], srsName) => {
        names.add(srsName);
        return [x + 1, y];
      },
    });
    expectClose(
      moved,
      arc({}).map(([x = 0, y = 0]) => [x + 1, y]),
    );
    expect([...names]).toEqual([LATITUDE_FIRST]);
    expectClose(arc({}, LATITUDE_FIRST, { reproject: false }), arc({}));
  });

  it.each<[string, RegExp, Arc]>([
    ["an unknown unit", /"furlong"/, { uom: "furlong" }],
    ["an unknown unit of the angles", /"gon"/, { angles: [0, 1], angleUom: "gon" }],
    ["more than a turn", /turn/, { angles: [0, 361] }],
    ["no radius", /radius/, { radius: "0" }],
    ["a radius below zero", /radius/, { radius: "-1" }],
    ["a pole in the circle", /pole/, { center: "89.95 10" }],
    ["the south pole in the circle", /pole/, { center: "-89.95 10" }],
    ["a center that is not a latitude", /latitude/, { center: "91 10" }],
    ["two centers", /center/, { center: "<gml:posList>50 10 51 11</gml:posList>" }],
    [
      "a center in another reference system",
      /reference system/,
      {
        center: `<gml:pointProperty><gml:Point srsName="${LONGITUDE_FIRST}"><gml:pos>10 50</gml:pos></gml:Point></gml:pointProperty>`,
      },
    ],
  ])("are an error with %s", (_name, message, options) => {
    expect(() => arc(options)).toThrow(CoordinatesError);
    expect(() => arc(options)).toThrow(message);
  });

  it("are an error without their angles", () => {
    const xml = curve(segment({ angles: [0, 90] }), LATITUDE_FIRST).replace(
      /<gml:endAngle.*<\/gml:endAngle>/,
      "",
    );
    expect(() => lineOf(xml)).toThrow(/startAngle and an endAngle/);
  });

  it("are an error in reference systems that are not like WGS 84", () => {
    const srsName = "urn:ogc:def:crs:EPSG::25832";
    const message = /CircleByCenterPoint.*25832/;
    expect(() => arc({}, srsName, { reproject: toOnePlace })).toThrow(message);
    expect(() => arc({}, srsName, { reproject: false })).toThrow(message);
    expect(() => arc({}, srsName)).toThrow(CoordinatesError);
    expect(() => lineOf(curve(segment({})), { reproject: toOnePlace })).toThrow(
      /CircleByCenterPoint/,
    );
  });
});
