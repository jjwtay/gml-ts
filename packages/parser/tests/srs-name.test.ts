import { describe, expect, it } from "vitest";

import { parseSrsName } from "../src/index.js";

describe("parseSrsName", () => {
  it.each([
    ["EPSG:4326", "EPSG", "4326", "xy"],
    ["http://www.opengis.net/gml/srs/epsg.xml#4326", "EPSG", "4326", "xy"],
    ["urn:ogc:def:crs:EPSG::4326", "EPSG", "4326", "yx"],
    ["urn:x-ogc:def:crs:EPSG:6.9:4326", "EPSG", "4326", "yx"],
    // As GeoServer writes it, without the part for the version.
    ["urn:x-ogc:def:crs:EPSG:4326", "EPSG", "4326", "yx"],
    ["urn:ogc:def:crs:EPSG::6697", "EPSG", "6697", "yx"],
    ["http://www.opengis.net/def/crs/EPSG/0/4326", "EPSG", "4326", "yx"],
    ["urn:ogc:def:crs:EPSG::25832", "EPSG", "25832", "xy"],
    ["urn:ogc:def:crs:EPSG::3035", "EPSG", "3035", "yx"],
    ["urn:ogc:def:crs:EPSG::4978", "EPSG", "4978", "xy"],
    ["urn:ogc:def:crs:OGC:1.3:CRS84", "OGC", "CRS84", "xy"],
    ["CRS:84", "OGC", "CRS84", "xy"],
  ])("reads %s", (srsName, authority, code, axisOrder) => {
    expect(parseSrsName(srsName)).toEqual({ authority, code, axisOrder });
  });

  it("does not know other names", () => {
    expect(parseSrsName("#local")).toBeUndefined();
  });
});
