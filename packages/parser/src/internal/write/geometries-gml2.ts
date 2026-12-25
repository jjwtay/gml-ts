/** The generated builders for the geometries of GML 2.1.2. */
import * as xml from "../../generated/gml2.xml.js";
import { type GeometryWriters, type VersionWriters } from "../support.js";
import { GML_NAMESPACE } from "../namespaces.js";

const geometries = {
  Point: { build: xml.buildPoint },
  LineString: { build: xml.buildLineString },
  LinearRing: { build: xml.buildLinearRing },
  Polygon: { build: xml.buildPolygon },
  MultiGeometry: { build: xml.buildMultiGeometry },
  MultiPoint: { build: xml.buildMultiPoint },
  MultiLineString: { build: xml.buildMultiLineString },
  MultiPolygon: { build: xml.buildMultiPolygon },
} satisfies GeometryWriters<"2">;

export const gml2Writers: VersionWriters<"2"> = {
  version: "2",
  namespace: GML_NAMESPACE,
  geometries,
  boundedBy: { build: xml.buildBoundedBy },
};
