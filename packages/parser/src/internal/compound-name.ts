/** The names of reference systems that are a horizontal and a vertical one together. */

/** `urn:ogc:def:crs,crs:EPSG::25832,crs:EPSG::5783` */
const URN = /^urn:(?:x-)?ogc:def:crs,(crs:[^,]+),(crs:[^,]+)$/i;
/** `http://www.opengis.net/def/crs-compound?1=...&2=...`, with a URL for each. */
const URL = /^https?:\/\/www\.opengis\.net\/def\/crs-compound\?1=([^&]+)&2=([^&]+)$/i;
/** `EPSG:25832+5783` */
const SHORT = /^(EPSG:\d+)\+(?:EPSG:)?(\d+)$/i;

/** A URL that is in the query of another can have these characters escaped. */
const unescaped = (url: string): string => url.replace(/%3A/gi, ":").replace(/%2F/gi, "/");

/** The names of the horizontal and the vertical system in `name`, if it has both. */
export function compoundParts(
  name: string,
): readonly [horizontal: string, vertical: string] | undefined {
  const [, first = "", second = ""] = URN.exec(name) ?? [];
  if (first !== "") {
    return [`urn:ogc:def:${first}`, `urn:ogc:def:${second}`];
  }
  const [, horizontal = "", vertical = ""] = URL.exec(name) ?? [];
  if (horizontal !== "") {
    return [unescaped(horizontal), unescaped(vertical)];
  }
  const [, code = "", height = ""] = SHORT.exec(name) ?? [];
  return code === "" ? undefined : [code, `EPSG:${height}`];
}
