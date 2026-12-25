/** The generated builders for the geometries of GML 3.1.1. */
import * as xml from "../../generated/gml31.xml.js";
import { type GeometryWriters, type VersionWriters } from "../support.js";
import { GML_NAMESPACE } from "../namespaces.js";

const geometries = {
  Point: { build: xml.buildPoint },
  LineString: { build: xml.buildLineString },
  Polygon: { build: xml.buildPolygon },
  LinearRing: { build: xml.buildLinearRing },
  Curve: { build: xml.buildCurve },
  OrientableCurve: { build: xml.buildOrientableCurve },
  Surface: { build: xml.buildSurface },
  OrientableSurface: { build: xml.buildOrientableSurface },
  Ring: { build: xml.buildRing },
  PolyhedralSurface: { build: xml.buildPolyhedralSurface },
  TriangulatedSurface: { build: xml.buildTriangulatedSurface },
  Tin: { build: xml.buildTin },
  Solid: { build: xml.buildSolid },
  MultiGeometry: { build: xml.buildMultiGeometry },
  MultiPoint: { build: xml.buildMultiPoint },
  MultiCurve: { build: xml.buildMultiCurve },
  MultiSurface: { build: xml.buildMultiSurface },
  MultiSolid: { build: xml.buildMultiSolid },
  MultiPolygon: { build: xml.buildMultiPolygon },
  MultiLineString: { build: xml.buildMultiLineString },
  CompositeCurve: { build: xml.buildCompositeCurve },
  CompositeSurface: { build: xml.buildCompositeSurface },
  CompositeSolid: { build: xml.buildCompositeSolid },
  GeometricComplex: { build: xml.buildGeometricComplex },
  Grid: { build: xml.buildGrid },
  RectifiedGrid: { build: xml.buildRectifiedGrid },
} satisfies GeometryWriters<"3.1">;

export const gml31Writers: VersionWriters<"3.1"> = {
  version: "3.1",
  namespace: GML_NAMESPACE,
  geometries,
  boundedBy: { build: xml.buildBoundedBy },
};
