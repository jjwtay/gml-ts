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
/** Those with three coordinates. */
const WITH_HEIGHT = new Set(["4979", "4937", "6697"]);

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
  return srs?.authority === "EPSG" && WITH_HEIGHT.has(srs.code) ? 3 : undefined;
}

/** What is wrong when the order of the axes of `srsName` is not known. */
export function unknownOrder(srsName: string | undefined): string {
  return `the order of the axes of "${srsName ?? ""}" is not known: give the option axisOrder`;
}
