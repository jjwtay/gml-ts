/** The names of coordinate reference systems. */

/** What a `srsName` says. */
export interface SrsName {
  /** Who defined the system: `"EPSG"` or `"OGC"`, for example. */
  readonly authority: string;
  /** Its code there, such as `"4326"` or `"CRS84"`. */
  readonly code: string;
  /**
   * The order of the coordinates: `"xy"` has the longitude or easting first, and
   * `"yx"` the latitude or northing.
   */
  readonly axisOrder: "xy" | "yx";
}

/** Names that have the axes in the order of the authority. */
const DEFINITIONS = [
  /^urn:(?:x-)?ogc:def:crs:([^:]+):(?:[^:]*:)?([^:]+)$/i,
  /^https?:\/\/www\.opengis\.net\/def\/crs\/([^/]+)\/[^/]+\/([^/]+)$/i,
];
/** Older names, which have x first by convention. */
const OLDER = [
  /^(EPSG|CRS):(\w+)$/i,
  /^https?:\/\/www\.opengis\.net\/gml\/srs\/(epsg)\.xml#(\w+)$/i,
];

/** Geographic systems outside of the codes 4000 to 4999, which have the latitude first. */
const GEOGRAPHIC = new Set([6318, 6668, 6697, 7844]);
/** Geocentric systems among the codes 4000 to 4999, which have x first. */
const GEOCENTRIC = new Set([4936, 4978]);
/** Projected systems that have the northing first, as [first, last] codes. */
const NORTHING_FIRST: readonly (readonly [number, number])[] = [
  [2176, 2180], // Poland
  [2193, 2193], // New Zealand
  [2326, 2326], // Hong Kong
  [2443, 2461], // Japan, JGD2000
  [3006, 3018], // Sweden
  [3034, 3035], // Europe
  [3346, 3346], // Lithuania
  [6669, 6687], // Japan, JGD2011
  [31466, 31469], // Germany, Gauss-Krüger
];

function isNorthingFirst(code: number): boolean {
  return (
    (code >= 4000 && code < 5000 && !GEOCENTRIC.has(code)) ||
    GEOGRAPHIC.has(code) ||
    NORTHING_FIRST.some(([first, last]) => code >= first && code <= last)
  );
}

/**
 * Reads the name of a coordinate reference system.
 *
 * The order of the axes depends on how the name is written. With
 * `urn:ogc:def:crs:EPSG::4326` and `http://www.opengis.net/def/crs/EPSG/0/4326`
 * it is that of the EPSG, latitude first. With `EPSG:4326` and
 * `http://www.opengis.net/gml/srs/epsg.xml#4326` programs write the longitude
 * first.
 *
 * The EPSG has thousands of systems and this package no copy of its list. It
 * knows the geographic ones by their range of codes and the more common
 * projected ones that have the northing first. Any other is taken as `"xy"`.
 *
 * @param srsName - The `srsName` of a geometry.
 * @returns `undefined` for a name of another form.
 *
 * @example
 * ```ts
 * parseSrsName("urn:ogc:def:crs:EPSG::4326"); // { authority: "EPSG", code: "4326", axisOrder: "yx" }
 * parseSrsName("EPSG:4326"); // { authority: "EPSG", code: "4326", axisOrder: "xy" }
 * ```
 */
export function parseSrsName(srsName: string): SrsName | undefined {
  const text = srsName.trim();
  const match = (patterns: readonly RegExp[]) =>
    patterns.map((pattern) => pattern.exec(text)).find((found) => found !== null);
  const definition = match(DEFINITIONS);
  const [, authority = "", code = ""] = definition ?? match(OLDER) ?? [];
  if (code === "") {
    return undefined;
  }
  if (authority.toUpperCase() === "CRS") {
    return { authority: "OGC", code: `CRS${code}`, axisOrder: "xy" };
  }
  const upper = authority.toUpperCase();
  const isYx = definition !== undefined && upper === "EPSG" && isNorthingFirst(Number(code));
  return { authority: upper, code, axisOrder: isYx ? "yx" : "xy" };
}
