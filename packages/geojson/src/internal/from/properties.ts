/** Writes the properties of a GeoJSON feature. */
import type { GmlProperty, GmlVersion } from "@gml-ts/parser";
import { createElement, createText } from "@xmlez/adapter";
import type { XmlElement } from "@xmlez/adapter";
import type { Geometry } from "geojson";

import { xmlName } from "./names.js";

const NIL = { "{http://www.w3.org/2001/XMLSchema-instance}nil": "true" };

const GEOMETRY_TYPES = new Set([
  "Point",
  "LineString",
  "Polygon",
  "MultiPoint",
  "MultiLineString",
  "MultiPolygon",
]);

function isGeometry(value: object): value is Geometry {
  if (!("type" in value) || typeof value.type !== "string") {
    return false;
  }
  return value.type === "GeometryCollection"
    ? "geometries" in value && Array.isArray(value.geometries)
    : GEOMETRY_TYPES.has(value.type) && "coordinates" in value && Array.isArray(value.coordinates);
}

const listOf = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : [value]);

/** The elements for the entries of an object. */
function elementsOf(value: object, declaration: Readonly<Record<string, string>>): XmlElement[] {
  return Object.entries(value).flatMap(([key, inner]) =>
    listOf(inner)
      .filter((item) => item !== undefined && item !== null)
      .map((item) =>
        createElement(
          xmlName(key),
          declaration,
          typeof item === "object" && item !== null
            ? elementsOf(item, {})
            : [createText(String(item))],
        ),
      ),
  );
}

export interface PropertyContext<V extends GmlVersion> {
  /** The namespace of the properties. */
  readonly namespace: string;
  /** The namespace of GML, for names with the prefix `gml:`. */
  readonly gml: string;
  readonly writeGeometry: (geometry: Geometry) => GmlProperty<V> & { readonly kind: "geometry" };
}

/** The GML properties for the value of a GeoJSON property: one for each item of a list. */
export function writeProperty<V extends GmlVersion>(
  key: string,
  value: unknown,
  { namespace, gml, writeGeometry }: PropertyContext<V>,
): GmlProperty<V>[] {
  const isGml = key.startsWith("gml:");
  const name = isGml
    ? { name: xmlName(key.slice(4)), namespace: gml }
    : { name: xmlName(key), namespace };
  return listOf(value).flatMap((item): GmlProperty<V>[] => {
    if (item === undefined) {
      return [];
    }
    if (item === null) {
      return [{ kind: "text", ...name, attributes: NIL, text: "" }];
    }
    if (typeof item !== "object") {
      return [{ kind: "text", ...name, text: String(item) }];
    }
    if (isGeometry(item)) {
      return [{ ...writeGeometry(item), ...name }];
    }
    const declaration: Record<string, string> = namespace === "" ? {} : { xmlns: namespace };
    const content = elementsOf(item, declaration);
    return content.length === 0
      ? [{ kind: "text", ...name, text: "" }]
      : [{ kind: "xml", ...name, content }];
  });
}
