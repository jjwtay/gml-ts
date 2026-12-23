/** The properties of GeoJSON features. */
import type {
  GmlFeature,
  GmlGeometryElement,
  GmlGeometryProperty,
  GmlProperty,
  GmlTextProperty,
} from "@gml-ts/parser";
import { getAttributes, getChildren, getTagName, isXmlText } from "@xmlez/adapter";
import type { XmlElement, XmlNode } from "@xmlez/adapter";
import type { Geometry } from "geojson";

import type { GmlProperties, ToGeoJsonOptions } from "../../types.js";

const XLINK_HREF = "{http://www.w3.org/1999/xlink}href";
const XSI_NIL = "{http://www.w3.org/2001/XMLSchema-instance}nil";

/**
 * Converts a geometry that is a property, or gives `undefined` when it cannot be.
 * `path` has the features that it is in, from the outermost.
 */
export type GeometryValue = (
  property: GmlGeometryProperty,
  path: readonly GmlFeature[],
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

/** What the properties of a feature are made with. */
export interface PropertiesContext {
  readonly options: ToGeoJsonOptions;
  /** The property that is the geometry of the GeoJSON feature, and so not in its properties. */
  readonly main: GmlProperty | undefined;
  readonly geometryValue: GeometryValue;
}

/** What another schema adds to a geometry, or `undefined` when that is nothing. */
export function addedTo(
  element: GmlGeometryElement | undefined,
  path: readonly GmlFeature[],
  context: PropertiesContext,
): Record<string, unknown> | undefined {
  const { properties = [] } = element ?? {};
  return element === undefined || properties.length === 0
    ? undefined
    : valuesOf({ ...element, kind: "Feature", properties }, path, context);
}

/** The value of a property with a geometry: GeoJSON, or an object when another schema adds to it. */
function geometryEntry(
  property: GmlGeometryProperty,
  path: readonly GmlFeature[],
  context: PropertiesContext,
): unknown {
  const added = addedTo(property.element, path, context);
  if (property === context.main) {
    return added;
  }
  const geometry = context.geometryValue(property, path);
  if (added === undefined || geometry === undefined) {
    return geometry ?? added;
  }
  return grouped([["geometry", geometry] as const, ...Object.entries(added)]);
}

/** The values of the properties of `owner`. `path` has the features that they are in. */
function valuesOf(
  owner: GmlFeature,
  path: readonly GmlFeature[],
  context: PropertiesContext,
): Record<string, unknown> {
  const { options } = context;
  const { properties } = owner;
  const own = new Set(properties.filter((property) => !isOfGml(property)).map(({ name }) => name));
  const entries = properties.flatMap((property) => {
    const { name } = property;
    const key = isOfGml(property) && own.has(name) ? `gml:${name}` : name;
    switch (property.kind) {
      case "text":
        return [[key, textValue(property, owner, options)] as const];
      case "geometry": {
        const value = geometryEntry(property, path, context);
        return value === undefined ? [] : [[key, value] as const];
      }
      case "features":
        return property.features.map((inner) => {
          const inside = propertiesOf([...path, inner], inner, context);
          return [key, inner.id === undefined ? inside : { "@id": inner.id, ...inside }] as const;
        });
      case "xml":
        return [[key, xmlValue(property.content, options.values === "detect")] as const];
    }
  });
  return grouped(entries);
}

/** The properties of `feature`, the last of `path`, without the geometry of the GeoJSON feature. */
export function propertiesOf(
  path: readonly GmlFeature[],
  feature: GmlFeature,
  context: PropertiesContext,
): GmlProperties {
  const { typeName = "@type" } = context.options;
  return {
    ...(typeName === false ? {} : { [typeName]: feature.name }),
    ...valuesOf(feature, path, context),
  };
}
