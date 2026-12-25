/** The generated parsers for the geometries of GML 3.2.1. */
import * as xml from "../../generated/gml32.xml.js";
import { type GeometryReaders, type VersionReaders } from "../support.js";
import { GML32_NAMESPACE } from "../namespaces.js";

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
  Shell: { parse: xml.parseShell },
  MultiGeometry: { parse: xml.parseMultiGeometry },
  MultiPoint: { parse: xml.parseMultiPoint },
  MultiCurve: { parse: xml.parseMultiCurve },
  MultiSurface: { parse: xml.parseMultiSurface },
  MultiSolid: { parse: xml.parseMultiSolid },
  GeometricComplex: { parse: xml.parseGeometricComplex },
  CompositeCurve: { parse: xml.parseCompositeCurve },
  CompositeSurface: { parse: xml.parseCompositeSurface },
  CompositeSolid: { parse: xml.parseCompositeSolid },
  Grid: { parse: xml.parseGrid },
  RectifiedGrid: { parse: xml.parseRectifiedGrid },
} satisfies GeometryReaders<"3.2">;

export const gml32Readers: VersionReaders<"3.2"> = {
  version: "3.2",
  namespace: GML32_NAMESPACE,
  geometries,
  boundedBy: { parse: xml.parseBoundedBy },
};
