/** The generated parsers for the geometries of GML 2.1.2. */
import * as xml from "../../generated/gml2.xml.js";
import { type GeometryReaders, type VersionReaders } from "../support.js";
import { GML_NAMESPACE } from "../namespaces.js";

const geometries = {
  Point: { parse: xml.parsePoint },
  LineString: { parse: xml.parseLineString },
  LinearRing: { parse: xml.parseLinearRing },
  Polygon: { parse: xml.parsePolygon },
  MultiGeometry: { parse: xml.parseMultiGeometry },
  MultiPoint: { parse: xml.parseMultiPoint },
  MultiLineString: { parse: xml.parseMultiLineString },
  MultiPolygon: { parse: xml.parseMultiPolygon },
} satisfies GeometryReaders<"2">;

export const gml2Readers: VersionReaders<"2"> = {
  version: "2",
  namespace: GML_NAMESPACE,
  geometries,
  boundedBy: { parse: xml.parseBoundedBy },
};
