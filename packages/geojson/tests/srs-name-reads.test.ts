import { parseGml, parseSrsName } from "@gml-ts/parser";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toGeoJson } from "../src/index.js";

// Counts the names that are read, which nothing in the result tells.
vi.mock("@gml-ts/parser", async (importOriginal) => {
  const original = await importOriginal<typeof import("@gml-ts/parser")>();
  return { ...original, parseSrsName: vi.fn<typeof parseSrsName>(original.parseSrsName) };
});

const LATITUDE_FIRST = "urn:ogc:def:crs:EPSG::4326";
const LONGITUDE_FIRST = "urn:ogc:def:crs:OGC:1.3:CRS84";

const line = (srsName: string) =>
  `<gml:LineString srsName="${srsName}"><gml:posList>1 2 3 4 5 6</gml:posList></gml:LineString>`;

const roads = (srsNames: readonly string[]) =>
  parseGml(
    `<gml:FeatureCollection xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:app="urn:app">${srsNames
      .map(
        (srsName) =>
          `<gml:featureMember><app:Road><app:at>${line(srsName)}</app:at></app:Road></gml:featureMember>`,
      )
      .join("")}</gml:FeatureCollection>`,
    adapter,
  );

describe("the names of reference systems in toGeoJson", () => {
  beforeEach(() => {
    vi.mocked(parseSrsName).mockClear();
  });

  it("are each read once, however many geometries and positions have them", () => {
    const document = roads([LATITUDE_FIRST, LONGITUDE_FIRST, LATITUDE_FIRST, LONGITUDE_FIRST]);
    const { features } = toGeoJson(document);
    expect(vi.mocked(parseSrsName).mock.calls).toEqual([[LATITUDE_FIRST], [LONGITUDE_FIRST]]);
    const swapped = [
      [2, 1],
      [4, 3],
      [6, 5],
    ];
    const kept = [
      [1, 2],
      [3, 4],
      [5, 6],
    ];
    expect(features.map(({ geometry }) => geometry)).toEqual(
      [swapped, kept, swapped, kept].map((coordinates) => ({ type: "LineString", coordinates })),
    );
  });

  it("are not remembered after the document", () => {
    const document = roads([LATITUDE_FIRST]);
    toGeoJson(document);
    toGeoJson(document);
    expect(parseSrsName).toHaveBeenCalledTimes(2);
  });
});
