/** The generated parsers for the geometries of GML 3.1.1. */
import * as xml from "../../generated/gml31.xml.js";
import { type GeometryReaders, type VersionReaders } from "../support.js";
import { GML_NAMESPACE } from "../namespaces.js";

const geometries = {
  Point: { parse: xml.parsePoint },
  LineString: { parse: xml.parseLineString },
  Polygon: { parse: xml.parsePolygon },
  LinearRing: { parse: xml.parseLinearRing },
  Curve: { parse: xml.parseCurve },
  OrientableCurve: { parse: xml.parseOrientableCurve },
  Surface: { parse: xml.parseSurface },
  OrientableSurface: { parse: xml.parseOrientableSurface },
  Ring: { parse: xml.parseRing },
  PolyhedralSurface: { parse: xml.parsePolyhedralSurface },
  TriangulatedSurface: { parse: xml.parseTriangulatedSurface },
  Tin: { parse: xml.parseTin },
  Solid: { parse: xml.parseSolid },
  MultiGeometry: { parse: xml.parseMultiGeometry },
  MultiPoint: { parse: xml.parseMultiPoint },
  MultiCurve: { parse: xml.parseMultiCurve },
  MultiSurface: { parse: xml.parseMultiSurface },
  MultiSolid: { parse: xml.parseMultiSolid },
  MultiPolygon: { parse: xml.parseMultiPolygon },
  MultiLineString: { parse: xml.parseMultiLineString },
  CompositeCurve: { parse: xml.parseCompositeCurve },
  CompositeSurface: { parse: xml.parseCompositeSurface },
  CompositeSolid: { parse: xml.parseCompositeSolid },
  GeometricComplex: { parse: xml.parseGeometricComplex },
  Grid: { parse: xml.parseGrid },
  RectifiedGrid: { parse: xml.parseRectifiedGrid },
} satisfies GeometryReaders<"3.1">;

export const gml31Readers: VersionReaders<"3.1"> = {
  version: "3.1",
  namespace: GML_NAMESPACE,
  geometries,
  boundedBy: { parse: xml.parseBoundedBy },
};
