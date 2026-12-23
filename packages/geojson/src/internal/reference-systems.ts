/** Which reference systems have the coordinates that GeoJSON needs. */
import { parseSrsName } from "@gml-ts/parser";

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

/** Whether the coordinates of `srsName` are longitudes and latitudes that can stay as they are. */
export function isLikeWgs84(srsName: string): boolean {
  const srs = parseSrsName(srsName);
  return (
    srs !== undefined &&
    (srs.authority === "EPSG"
      ? LIKE_WGS84.has(srs.code)
      : srs.authority === "OGC" && /^CRS(?:83|84h?)$/i.test(srs.code))
  );
}

/** How many numbers a position of `srsName` has, where its name tells. */
export function dimensionOf(srsName: string | undefined): number | undefined {
  const srs = srsName === undefined ? undefined : parseSrsName(srsName);
  if (srs === undefined) {
    return undefined;
  }
  const code = Number(srs.code);
  const hasHeight =
    srs.vertical !== undefined ||
    (srs.authority === "EPSG" &&
      WITH_HEIGHT.some(([first, last]) => code >= first && code <= last));
  return hasHeight ? 3 : undefined;
}

/** What is wrong when the order of the axes of `srsName` is not known. */
export function unknownOrder(srsName: string | undefined): string {
  return `the order of the axes of "${srsName ?? ""}" is not known: give the option axisOrder`;
}
