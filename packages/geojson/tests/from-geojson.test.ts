import { buildGml, type Gml2Document, type Gml32Document, parseGml } from "@gml-ts/parser";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { describe, expect, expectTypeOf, it } from "vitest";

import { fromGeoJson, toGeoJson } from "../src/index.js";

const RING = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 0],
];
const GEOMETRIES: readonly Geometry[] = [
  { type: "Point", coordinates: [13.4, 52.5] },
  { type: "Point", coordinates: [13.4, 52.5, 30] },
  { type: "LineString", coordinates: RING },
  { type: "Polygon", coordinates: [RING, RING.toReversed()] },
  { type: "MultiPoint", coordinates: RING },
  { type: "MultiLineString", coordinates: [RING, RING] },
  { type: "MultiPolygon", coordinates: [[RING], [RING]] },
  { type: "GeometryCollection", geometries: [{ type: "Point", coordinates: [1, 2] }] },
];
const VERSIONS = ["2", "3.1", "3.2"] as const;

const feature = (
  properties: Feature["properties"],
  geometry: Geometry | null = null,
): Feature<Geometry | null> => ({ type: "Feature", id: "a", properties, geometry });

describe("fromGeoJson", () => {
  it.each(VERSIONS)("gives GML %s that toGeoJson reads as the same", (version) => {
    const geojson: FeatureCollection = {
      type: "FeatureCollection",
      features: GEOMETRIES.map((geometry, index) => ({
        type: "Feature",
        id: `f${index}`,
        properties: { "@type": "Place", name: "x", tags: ["a", "b"], none: null, in: { b: "c" } },
        geometry,
      })),
    };
    const xml = buildGml(fromGeoJson(geojson, { version }), adapter);
    const document = parseGml(xml, adapter, { onReport: ({ message }) => expect.fail(message) });
    expect(document.version).toBe(version);
    expect(toGeoJson(document)).toEqual(geojson);
  });

  it("writes the axes in the order of the reference system", () => {
    const point: Geometry = { type: "Point", coordinates: [13.4, 52.5] };
    expect(buildGml(fromGeoJson(point), adapter)).toMatch(
      /srsName="urn:ogc:def:crs:EPSG::4326"[^>]*>\s*<gml:pos>52\.5 13\.4</,
    );
    expect(buildGml(fromGeoJson(point, { version: "2" }), adapter)).toMatch(
      /srsName="EPSG:4326"[^>]*>\s*<gml:coordinates>13\.4,52\.5</,
    );
    expect(() => fromGeoJson(point, { srsName: "EPSG:25832" })).toThrow(/reproject/);
    const projected = fromGeoJson(point, {
      srsName: "urn:ogc:def:crs:EPSG::3035",
      reproject: ([x = 0, y = 0]) => [x * 10, y * 10],
    });
    expect(buildGml(projected, adapter)).toContain("<gml:pos>525 134<");
  });

  it("needs the order of the axes where it is not known", () => {
    const point: Geometry = { type: "Point", coordinates: [13, 52] };
    const options = {
      srsName: "urn:ogc:def:crs:EPSG::20004",
      reproject: ([x = 0, y = 0]: readonly number[]) => [x * 10, y * 10],
    };
    expect(() => fromGeoJson(point, options)).toThrow(TypeError);
    expect(() => fromGeoJson(point, options)).toThrow(/EPSG::20004.*axisOrder/);
    const written = (axisOrder: "xy" | "yx") =>
      buildGml(fromGeoJson(point, { ...options, axisOrder }), adapter);
    expect(written("yx")).toContain("<gml:pos>520 130<");
    expect(written("xy")).toContain("<gml:pos>130 520<");
  });

  it("writes the axes in another order when told to", () => {
    const point: Geometry = { type: "Point", coordinates: [13, 52] };
    expect(buildGml(fromGeoJson(point, { axisOrder: "xy" }), adapter)).toContain("<gml:pos>13 52<");
  });

  it("names the features", () => {
    const options = { name: "Road", namespace: "urn:app", prefix: "app" };
    const xml = buildGml(fromGeoJson(feature({ lanes: 2 }), options), adapter);
    expect(xml).toMatch(/^<app:Road [^>]*gml:id="a"/);
    expect(xml).toContain("<app:lanes>2</app:lanes>");
  });

  it("gives every object of GML 3.2 an id of its own", () => {
    const point: Geometry = { type: "Point", coordinates: [1, 2] };
    const xml = buildGml(
      fromGeoJson({
        type: "FeatureCollection",
        features: [
          { type: "Feature", id: 7, properties: null, geometry: point },
          { type: "Feature", id: 7, properties: null, geometry: point },
          { type: "Feature", properties: null, geometry: point },
        ],
      }),
      adapter,
    );
    const ids = [...xml.matchAll(/gml:id="([^"]*)"/g)].map((match) => match[1] ?? "");
    expect(ids).toHaveLength(7);
    expect(new Set(ids).size).toBe(7);
    expect(ids.every((id) => /^[A-Za-z_][\w.-]*$/.test(id))).toBe(true);
  });

  it("makes names of properties valid in XML", () => {
    const document = fromGeoJson(feature({ "a b": 1, "2x": 2, "gml:name": "n", "": 0 }));
    const { features } = toGeoJson(parseGml(buildGml(document, adapter), adapter));
    expect(features[0]?.properties).toEqual({
      "@type": "Feature",
      a_b: "1",
      _2x: "2",
      name: "n",
      _: "0",
    });
  });

  it("keeps a geometry in the properties", () => {
    const properties = { center: { type: "Point", coordinates: [1, 2] } };
    const geojson = toGeoJson(fromGeoJson(feature(properties, GEOMETRIES[2] ?? null)));
    expect(geojson.features[0]).toMatchObject({ geometry: { type: "LineString" }, properties });
  });

  it("has types that follow the version", () => {
    expectTypeOf(fromGeoJson(feature(null))).toEqualTypeOf<Gml32Document>();
    expectTypeOf(fromGeoJson(feature(null), { version: "2" })).toEqualTypeOf<Gml2Document>();
  });
});
