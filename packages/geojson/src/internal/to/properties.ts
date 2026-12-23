/** The properties of GeoJSON features. */
import type { GmlFeature, GmlGeometryProperty, GmlProperty, GmlTextProperty } from "@gml-ts/parser";
import { getAttributes, getChildren, getTagName, isXmlText } from "@xmlez/adapter";
import type { XmlElement, XmlNode } from "@xmlez/adapter";
import type { Geometry } from "geojson";

import type { GmlProperties, ToGeoJsonOptions } from "../../types.js";

const XLINK_HREF = "{http://www.w3.org/1999/xlink}href";
const XSI_NIL = "{http://www.w3.org/2001/XMLSchema-instance}nil";

/** Converts a geometry that is a property, or gives `undefined` when it cannot be. */
export type GeometryValue = (
  property: GmlGeometryProperty,
  feature: GmlFeature,
) => Geometry | undefined;

/** Values by name, with a list for those of a name that is there several times. */
function grouped(entries: Iterable<readonly [name: string, value: unknown]>) {
  const groups = new Map<string, unknown[]>();
  for (const [name, value] of entries) {
    const group = groups.get(name);
    if (group === undefined) {
      groups.set(name, [value]);
    } else {
      group.push(value);
    }
  }
  return Object.fromEntries(
    [...groups].map(([name, values]) => [name, values.length === 1 ? values[0] : values]),
  );
}

function detect(text: string): unknown {
  if (text === "true" || text === "false") {
    return text === "true";
  }
  const number = Number(text);
  return text !== "" && Number.isFinite(number) && String(number) === text ? number : text;
}

function textValue(
  property: GmlTextProperty,
  feature: GmlFeature,
  { values = "text" }: ToGeoJsonOptions,
): unknown {
  const { attributes = {} } = property;
  const text = property.text.trim();
  if (/^(?:true|1)$/.test(attributes[XSI_NIL] ?? "")) {
    return null;
  }
  if (typeof values === "function") {
    return values(property, feature);
  }
  if (text === "" && attributes[XLINK_HREF] !== undefined) {
    return attributes[XLINK_HREF];
  }
  return values === "detect" ? detect(text) : text;
}

const localName = (name: string): string => name.slice(name.indexOf(":") + 1);

/** Elements as objects by their names, and one that has text as the text. */
function xmlValue(nodes: readonly XmlNode[], detects: boolean): unknown {
  const elements = nodes.filter((node): node is XmlElement => !isXmlText(node));
  if (elements.length === 0) {
    const text = nodes
      .map((node) => (isXmlText(node) ? node["#text"] : ""))
      .join("")
      .trim();
    return detects ? detect(text) : text;
  }
  return grouped(
    elements.map((element) => {
      const children = getChildren(element);
      const link = Object.entries(getAttributes(element)).find(([name]) => name.endsWith(":href"));
      const value =
        children.length === 0 && link !== undefined ? link[1] : xmlValue(children, detects);
      return [localName(getTagName(element)), value];
    }),
  );
}

function isOfGml({ namespace }: GmlProperty): boolean {
  return /^http:\/\/www\.opengis\.net\/gml(?:\/|$)/.test(namespace);
}

/** The properties of `feature` without `main`, which is its geometry. */
export function propertiesOf(
  feature: GmlFeature,
  main: GmlProperty | undefined,
  options: ToGeoJsonOptions,
  geometryValue: GeometryValue,
): GmlProperties {
  const { typeName = "@type", values } = options;
  const own = new Set(
    feature.properties.filter((property) => !isOfGml(property)).map(({ name }) => name),
  );
  const entries = feature.properties.flatMap((property) => {
    if (property === main) {
      return [];
    }
    const { name } = property;
    const key = isOfGml(property) && own.has(name) ? `gml:${name}` : name;
    switch (property.kind) {
      case "text":
        return [[key, textValue(property, feature, options)] as const];
      case "geometry": {
        const geometry = geometryValue(property, feature);
        return geometry === undefined ? [] : [[key, geometry] as const];
      }
      case "features":
        return property.features.map((inner) => {
          const inside = propertiesOf(inner, undefined, options, geometryValue);
          return [key, inner.id === undefined ? inside : { "@id": inner.id, ...inside }] as const;
        });
      case "xml":
        return [[key, xmlValue(property.content, values === "detect")] as const];
    }
  });
  return { ...(typeName === false ? {} : { [typeName]: feature.name }), ...grouped(entries) };
}
