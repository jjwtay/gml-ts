/** The namespaces that this package knows. */

/** GML 2 and 3.1. */
export const GML_NAMESPACE = "http://www.opengis.net/gml";
/** GML 3.2. */
export const GML32_NAMESPACE = "http://www.opengis.net/gml/3.2";
export const XLINK_NAMESPACE = "http://www.w3.org/1999/xlink";
export const XSI_NAMESPACE = "http://www.w3.org/2001/XMLSchema-instance";
export const XML_NAMESPACE = "http://www.w3.org/XML/1998/namespace";
export const WFS20_NAMESPACE = "http://www.opengis.net/wfs/2.0";
export const OGC_NAMESPACE = "http://www.opengis.net/ogc";

/** Whether `namespace` is that of what the services of the OGC have in common, of any version. */
export function isOws(namespace: string): boolean {
  return /^http:\/\/www\.opengis\.net\/ows(?:\/|$)/.test(namespace);
}

/** Whether `namespace` is one of the Web Feature Service, of any version. */
export function isWfs(namespace: string): boolean {
  return /^http:\/\/www\.opengis\.net\/wfs(?:\/|$)/.test(namespace);
}
