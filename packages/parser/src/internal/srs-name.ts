/** The names of coordinate reference systems. */
import { axisOrderOf } from "./axis-order.js";
import { compoundParts } from "./compound-name.js";

/** What a `srsName` says. */
export interface SrsName {
  /** Who defined the system: `"EPSG"` or `"OGC"`, for example. */
  readonly authority: string;
  /** Its code there, such as `"4326"` or `"CRS84"`. */
  readonly code: string;
  /**
   * The order of the coordinates: `"xy"` has the longitude or easting first, and
   * `"yx"` the latitude or northing. `undefined` when it is not known.
   */
  readonly axisOrder: "xy" | "yx" | undefined;
  /**
   * The system of the heights, in a name that has one beside the horizontal
   * system. A position then has the height as its third number. A single code
   * can stand for both as well, and has nothing here.
   */
  readonly vertical?: { readonly authority: string; readonly code: string };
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

/** Reads the name of one system. */
function parseSingle(text: string): SrsName | undefined {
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
  const axisOrder =
    definition === undefined || (upper === "OGC" && /^CRS\d/i.test(code))
      ? "xy"
      : upper === "EPSG"
        ? axisOrderOf(Number(code))
        : undefined;
  return { authority: upper, code, axisOrder };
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
 * knows those from 4000 to 4999, where most geographic ones are, and the more
 * common ones elsewhere. The `axisOrder` of any other is `undefined`, and so is
 * that of the systems of other authorities, except for `CRS84` and its like of
 * the OGC.
 *
 * A name can have a vertical system too, as
 * `urn:ogc:def:crs,crs:EPSG::25832,crs:EPSG::5783` and `EPSG:25832+5783` do. The
 * result is then the horizontal system, with the other one as `vertical`.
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
  const parts = compoundParts(text);
  if (parts === undefined) {
    return parseSingle(text);
  }
  const [horizontal, vertical] = parts.map(parseSingle);
  return horizontal === undefined || vertical === undefined
    ? undefined
    : { ...horizontal, vertical: { authority: vertical.authority, code: vertical.code } };
}
