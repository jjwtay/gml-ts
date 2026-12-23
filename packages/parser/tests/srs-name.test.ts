import { describe, expect, expectTypeOf, it } from "vitest";

import { parseSrsName, type SrsName } from "../src/index.js";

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

  it.each([
    [4087, "WGS 84 / World Equidistant Cylindrical"],
    [4328, "WGS 84, geocentric"],
    [4484, "Mexico ITRF92 / UTM zone 11N"],
    [4559, "RRAF 1991 / UTM zone 20N"],
    [4647, "ETRS89 / UTM zone 32N (zE-N)"],
    [4896, "ITRF2005, geocentric"],
    [4919, "ITRF2000, geocentric"],
    [28992, "Amersfoort / RD New"],
    [2154, "RGF93 / Lambert-93"],
    [3857, "WGS 84 / Pseudo-Mercator"],
    [25832, "ETRS89 / UTM zone 32N"],
    [27700, "OSGB36 / British National Grid"],
    [32760, "WGS 84 / UTM zone 60S"],
  ])("has x first in %i, %s", (code) => {
    expect(parseSrsName(`urn:ogc:def:crs:EPSG::${code}`)?.axisOrder).toBe("xy");
  });

  it.each([
    [4258, "ETRS89"],
    [4386, "ISN93, with a height"],
    [4490, "China Geodetic Coordinate System 2000"],
    [4547, "CGCS2000 / 3-degree Gauss-Kruger CM 114E"],
    [4937, "ETRS89, with a height"],
    [3059, "LKS-92 / Latvia TM"],
    [3301, "Estonian Coordinate System of 1997"],
    [3844, "Pulkovo 1942(58) / Stereo70"],
    [5110, "ETRS89 / NTM zone 10"],
    [5186, "KGD2002 / Central Belt 2010"],
    [31257, "MGI / Austria GK M28"],
    [7912, "ITRF2014, with a height"],
    [9518, "WGS 84 + EGM2008 height"],
  ])("has y first in %i, %s", (code) => {
    expect(parseSrsName(`urn:ogc:def:crs:EPSG::${code}`)?.axisOrder).toBe("yx");
  });

  it.each([
    ["a code that it does not have", "urn:ogc:def:crs:EPSG::20004", "EPSG", "20004"],
    ["southing and westing", "urn:ogc:def:crs:EPSG::5513", "EPSG", "5513"],
    ["another authority", "http://www.opengis.net/def/crs/IAU/2015/49900", "IAU", "49900"],
  ])("does not guess the order for %s", (_, srsName, authority, code) => {
    expect(parseSrsName(srsName)).toEqual({ authority, code, axisOrder: undefined });
  });

  it("takes the older names as x first, whatever the code", () => {
    expect(parseSrsName("EPSG:20004")?.axisOrder).toBe("xy");
  });

  it("has a type that says that the order can be unknown", () => {
    expectTypeOf<SrsName["axisOrder"]>().toEqualTypeOf<"xy" | "yx" | undefined>();
  });

  const UTM = { authority: "EPSG", code: "25832", axisOrder: "xy" };
  const GAUSS_KRUGER = { authority: "EPSG", code: "31468", axisOrder: "yx" };
  const HEIGHT = { authority: "EPSG", code: "5783" };
  const OGC_URL = "http://www.opengis.net/def";
  it.each([
    ["urn:ogc:def:crs,crs:EPSG::25832,crs:EPSG::5783", UTM],
    ["urn:ogc:def:crs,crs:EPSG:6.12:25832,crs:EPSG:6.12:5783", UTM],
    ["urn:ogc:def:crs,crs:EPSG::31468,crs:EPSG::5783", GAUSS_KRUGER],
    [
      `${OGC_URL}/crs-compound?1=${OGC_URL}/crs/EPSG/0/31468&2=${OGC_URL}/crs/EPSG/0/5783`,
      GAUSS_KRUGER,
    ],
    [
      `${OGC_URL}/crs-compound?1=${encodeURIComponent(`${OGC_URL}/crs/EPSG/0/25832`)}&2=${encodeURIComponent(`${OGC_URL}/crs/EPSG/0/5783`)}`,
      UTM,
    ],
    ["EPSG:25832+5783", UTM],
    // The older form has x first here as well.
    ["EPSG:31468+5783", { ...GAUSS_KRUGER, axisOrder: "xy" }],
    ["EPSG:25832+EPSG:5783", UTM],
  ])("reads the horizontal and the vertical system of %s", (srsName, horizontal) => {
    expect(parseSrsName(srsName)).toEqual({ ...horizontal, vertical: HEIGHT });
  });

  it("does not guess the order of an unknown system with a height", () => {
    expect(parseSrsName("urn:ogc:def:crs,crs:EPSG::20004,crs:EPSG::5783")).toMatchObject({
      code: "20004",
      axisOrder: undefined,
    });
  });

  it.each([
    "urn:ogc:def:crs,crs:EPSG::25832",
    "urn:ogc:def:crs,crs:EPSG::25832,cs:EPSG::4400",
    "http://www.opengis.net/def/crs-compound?1=x&2=y",
    "http://www.opengis.net/def/crs-compound?1=%&2=%",
    "EPSG:25832+",
  ])("does not know the incomplete name %s", (srsName) => {
    expect(parseSrsName(srsName)).toBeUndefined();
  });

  it("does not know other names", () => {
    expect(parseSrsName("#local")).toBeUndefined();
  });
});
