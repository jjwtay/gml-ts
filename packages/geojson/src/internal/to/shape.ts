/**
 * The geometries of all versions as one type. They have the same structure, and
 * differ in the names of the properties that hold other geometries.
 */
import type { Measure } from "./measures.js";

type Many = Shape | readonly Shape[];

/** A geometry, a part of one, or an element that holds others. */
export interface Shape {
  readonly kind?: string;
  readonly id?: string;
  readonly gid?: string;
  readonly srsName?: string;
  readonly srsDimension?: number;
  readonly href?: string;
  readonly orientation?: string;

  readonly pos?: Many;
  readonly posList?: Shape;
  readonly coordinates?: Shape;
  readonly coord?: Many;
  readonly items?: readonly Shape[];
  readonly value?: string | readonly number[];
  readonly decimal?: string;
  readonly cs?: string;
  readonly ts?: string;
  readonly X?: number;
  readonly Y?: number;
  readonly Z?: number;

  readonly exterior?: Shape;
  readonly interior?: readonly Shape[];
  readonly outerBoundaryIs?: Shape;
  readonly innerBoundaryIs?: readonly Shape[];
  readonly segments?: Shape;
  readonly patches?: Shape;
  readonly polygonPatches?: Shape;
  readonly trianglePatches?: Shape;
  readonly baseCurve?: Shape;
  readonly baseSurface?: Shape;

  readonly pointProperty?: Shape;
  readonly pointRep?: Shape;
  readonly radius?: Measure;
  readonly startAngle?: Measure;
  readonly endAngle?: Measure;

  readonly pointMember?: readonly Shape[];
  readonly pointMembers?: Shape;
  readonly lineStringMember?: readonly Shape[];
  readonly curveMember?: Many;
  readonly curveMembers?: Shape;
  readonly polygonMember?: readonly Shape[];
  readonly surfaceMember?: readonly Shape[];
  readonly surfaceMembers?: Shape;
  readonly solidMember?: readonly Shape[];
  readonly solidMembers?: Shape;
  readonly geometryMember?: readonly Shape[];
  readonly geometryMembers?: Shape;

  readonly _Geometry?: Many;
  readonly AbstractGeometry?: Many;
  readonly _Curve?: Many;
  readonly AbstractCurve?: Many;
  readonly _Surface?: Many;
  readonly AbstractSurface?: Many;
  readonly _Ring?: Many;
  readonly AbstractRing?: Many;
  readonly _Solid?: Many;
  readonly AbstractSolid?: Many;
  readonly _CurveSegment?: Many;
  readonly AbstractCurveSegment?: Many;
  readonly _SurfacePatch?: Many;
  readonly AbstractSurfacePatch?: Many;
  readonly Point?: Many;
  readonly LineString?: Many;
  readonly LinearRing?: Many;
  readonly Polygon?: Many;
  readonly PolygonPatch?: Many;
  readonly Triangle?: Many;
  readonly Shell?: Many;
}

/** Properties that hold any member of a group. Each has its `kind`. */
const GROUPS = [
  "_Geometry",
  "AbstractGeometry",
  "_Curve",
  "AbstractCurve",
  "_Surface",
  "AbstractSurface",
  "_Ring",
  "AbstractRing",
  "_Solid",
  "AbstractSolid",
  "_CurveSegment",
  "AbstractCurveSegment",
  "_SurfacePatch",
  "AbstractSurfacePatch",
] as const;

/** Properties that hold one element, whose name is their own. */
const ELEMENTS = [
  "Point",
  "LineString",
  "LinearRing",
  "Polygon",
  "PolygonPatch",
  "Triangle",
  "Shell",
] as const;

/** `value` as a list. */
export function listOf(value: Many | undefined): readonly Shape[] {
  return value === undefined ? [] : isList(value) ? value : [value];
}

function isList(value: Many): value is readonly Shape[] {
  return Array.isArray(value);
}

/** The geometries that are written in `holder`, each with its `kind`. */
export function heldBy(holder: Shape): Shape[] {
  return [
    ...GROUPS.flatMap((name) => listOf(holder[name])),
    ...ELEMENTS.flatMap((kind) => listOf(holder[kind]).map((shape) => ({ ...shape, kind }))),
  ];
}
