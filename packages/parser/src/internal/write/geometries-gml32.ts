/** The generated builders for the geometries of GML 3.2.1. */
import * as xml from "../../generated/gml32.xml.js";
import { type GeometryWriters, type VersionWriters } from "../support.js";
import { GML32_NAMESPACE } from "../namespaces.js";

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
  Shell: { build: xml.buildShell },
  MultiGeometry: { build: xml.buildMultiGeometry },
  MultiPoint: { build: xml.buildMultiPoint },
  MultiCurve: { build: xml.buildMultiCurve },
  MultiSurface: { build: xml.buildMultiSurface },
  MultiSolid: { build: xml.buildMultiSolid },
  GeometricComplex: { build: xml.buildGeometricComplex },
  CompositeCurve: { build: xml.buildCompositeCurve },
  CompositeSurface: { build: xml.buildCompositeSurface },
  CompositeSolid: { build: xml.buildCompositeSolid },
  Grid: { build: xml.buildGrid },
  RectifiedGrid: { build: xml.buildRectifiedGrid },
} satisfies GeometryWriters<"3.2">;

export const gml32Writers: VersionWriters<"3.2"> = {
  version: "3.2",
  namespace: GML32_NAMESPACE,
  geometries,
  boundedBy: { build: xml.buildBoundedBy },
};
