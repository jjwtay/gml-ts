/** The generated functions for the geometries of GML 2.1.2. */
import * as xml from "../generated/gml2.xml.js";
import { type GeometryCodecs, type VersionSupport } from "./support.js";
import { GML_NAMESPACE } from "./namespaces.js";

const geometries = {
  Point: { parse: xml.parsePoint, build: xml.buildPoint },
  LineString: { parse: xml.parseLineString, build: xml.buildLineString },
  LinearRing: { parse: xml.parseLinearRing, build: xml.buildLinearRing },
  Polygon: { parse: xml.parsePolygon, build: xml.buildPolygon },
  MultiGeometry: { parse: xml.parseMultiGeometry, build: xml.buildMultiGeometry },
  MultiPoint: { parse: xml.parseMultiPoint, build: xml.buildMultiPoint },
  MultiLineString: { parse: xml.parseMultiLineString, build: xml.buildMultiLineString },
  MultiPolygon: { parse: xml.parseMultiPolygon, build: xml.buildMultiPolygon },
} satisfies GeometryCodecs<"2">;

export const gml2Support: VersionSupport<"2"> = {
  version: "2",
  namespace: GML_NAMESPACE,
  geometries,
  boundedBy: { parse: xml.parseBoundedBy, build: xml.buildBoundedBy },
};
