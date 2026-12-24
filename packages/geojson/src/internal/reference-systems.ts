/** Which reference systems have the coordinates that GeoJSON needs. */
import { parseSrsName, type SrsName } from "@gml-ts/parser";

/** Geographic systems that are WGS 84, or within about two metres of it. */
const LIKE_WGS84 = new Set([
  "4326", // WGS 84
  "4979", // WGS 84, with a height
  "4258", // ETRS89
  "4937", // ETRS89, with a height
  "4269", // NAD83
  "6318", // NAD83(2011)
  "4283", // GDA94
  "7844", // GDA2020
  "4167", // NZGD2000
  "4612", // JGD2000
  "6668", // JGD2011
  "6697", // JGD2011, with a height
]);
/** The more common systems with three coordinates, as [first, last] codes. */
const WITH_HEIGHT: readonly (readonly [number, number])[] = [
  [4937, 4937], // ETRS89
  [4979, 4979], // WGS 84
  [5554, 5556], // Germany
  [5698, 5699], // France
  [5845, 5857], // Sweden
  [5972, 5976], // Norway
  [6319, 6319], // United States
  [6696, 6697], // Japan
  [7405, 7405], // Great Britain
  [7409, 7409], // Europe
  [7415, 7415], // Netherlands
  [7423, 7423], // Europe
  [7843, 7843], // Australia
  [7912, 7912], // ITRF2014
  [9518, 9518], // WGS 84
  [9989, 9989], // ITRF2020
];

/** What the name of a reference system tells about the positions in it. */
export interface ReferenceSystem {
  /** The order of the axes, or `undefined` when it is not known. */
  readonly axisOrder: SrsName["axisOrder"];
  /** Whether its coordinates are longitudes and latitudes that can stay as they are. */
  readonly isLikeWgs84: boolean;
  /** How many numbers a position has, where the name tells. */
  readonly dimension: number | undefined;
}

function likeWgs84({ authority, code }: SrsName): boolean {
  return authority === "EPSG"
    ? LIKE_WGS84.has(code)
    : authority === "OGC" && /^CRS(?:83|84h?)$/i.test(code);
}

function hasHeight({ authority, code, vertical }: SrsName): boolean {
  const number = Number(code);
  return (
    vertical !== undefined ||
    (authority === "EPSG" && WITH_HEIGHT.some(([first, last]) => number >= first && number <= last))
  );
}

/** Reads the name of a reference system. */
export function referenceSystemOf(srsName: string): ReferenceSystem {
  const srs = parseSrsName(srsName);
  return {
    axisOrder: srs?.axisOrder,
    isLikeWgs84: srs !== undefined && likeWgs84(srs),
    dimension: srs !== undefined && hasHeight(srs) ? 3 : undefined,
  };
}

/** Gives the reference system with a name. */
export type SystemOf = (srsName: string) => ReferenceSystem;

/**
 * Reads each name once. The same few come with every position of a document. Make
 * one for each document, since the names are from there and are all kept.
 */
export function referenceSystems(): SystemOf {
  const systems = new Map<string, ReferenceSystem>();
  return (srsName) => {
    const known = systems.get(srsName);
    if (known !== undefined) {
      return known;
    }
    const system = referenceSystemOf(srsName);
    systems.set(srsName, system);
    return system;
  };
}

/** What is wrong when the order of the axes of `srsName` is not known. */
export function unknownOrder(srsName: string | undefined): string {
  return `the order of the axes of "${srsName ?? ""}" is not known: give the option axisOrder`;
}
