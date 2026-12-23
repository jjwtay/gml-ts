/** The generated functions for the geometries of GML 3.1.1. */
import * as xml from "../generated/gml31.xml.js";
import { type GeometryCodecs, type VersionSupport } from "./support.js";
import { GML_NAMESPACE } from "./namespaces.js";

const geometries = {
  Point: { parse: xml.parsePoint, build: xml.buildPoint },
  LineString: { parse: xml.parseLineString, build: xml.buildLineString },
  Polygon: { parse: xml.parsePolygon, build: xml.buildPolygon },
  LinearRing: { parse: xml.parseLinearRing, build: xml.buildLinearRing },
  Curve: { parse: xml.parseCurve, build: xml.buildCurve },
  OrientableCurve: { parse: xml.parseOrientableCurve, build: xml.buildOrientableCurve },
  Surface: { parse: xml.parseSurface, build: xml.buildSurface },
  OrientableSurface: { parse: xml.parseOrientableSurface, build: xml.buildOrientableSurface },
  Ring: { parse: xml.parseRing, build: xml.buildRing },
  PolyhedralSurface: { parse: xml.parsePolyhedralSurface, build: xml.buildPolyhedralSurface },
  TriangulatedSurface: { parse: xml.parseTriangulatedSurface, build: xml.buildTriangulatedSurface },
  Tin: { parse: xml.parseTin, build: xml.buildTin },
  Solid: { parse: xml.parseSolid, build: xml.buildSolid },
  MultiGeometry: { parse: xml.parseMultiGeometry, build: xml.buildMultiGeometry },
  MultiPoint: { parse: xml.parseMultiPoint, build: xml.buildMultiPoint },
  MultiCurve: { parse: xml.parseMultiCurve, build: xml.buildMultiCurve },
  MultiSurface: { parse: xml.parseMultiSurface, build: xml.buildMultiSurface },
  MultiSolid: { parse: xml.parseMultiSolid, build: xml.buildMultiSolid },
  MultiPolygon: { parse: xml.parseMultiPolygon, build: xml.buildMultiPolygon },
  MultiLineString: { parse: xml.parseMultiLineString, build: xml.buildMultiLineString },
  CompositeCurve: { parse: xml.parseCompositeCurve, build: xml.buildCompositeCurve },
  CompositeSurface: { parse: xml.parseCompositeSurface, build: xml.buildCompositeSurface },
  CompositeSolid: { parse: xml.parseCompositeSolid, build: xml.buildCompositeSolid },
  GeometricComplex: { parse: xml.parseGeometricComplex, build: xml.buildGeometricComplex },
  Grid: { parse: xml.parseGrid, build: xml.buildGrid },
  RectifiedGrid: { parse: xml.parseRectifiedGrid, build: xml.buildRectifiedGrid },
} satisfies GeometryCodecs<"3.1">;

export const gml31Support: VersionSupport<"3.1"> = {
  version: "3.1",
  namespace: GML_NAMESPACE,
  geometries,
  boundedBy: { parse: xml.parseBoundedBy, build: xml.buildBoundedBy },
};
