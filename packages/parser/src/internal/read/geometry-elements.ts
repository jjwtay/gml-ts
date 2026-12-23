/** Elements of other schemas that are geometries, going by the option `geometryElements`. */
import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  type XmlElement,
} from "@xmlez/adapter";

import type { GmlReadReport } from "../../types.js";
import { XLINK_NAMESPACE, XML_NAMESPACE, XSI_NAMESPACE } from "../namespaces.js";
import { type Aliases, type Located, locateChildren } from "./element.js";
import { declaredPrefix, resolve, type Scope } from "./scope.js";

export interface GeometryElements {
  /** The namespace of GML. */
  readonly namespace: string;
  readonly aliases: Aliases;
  /** The names of geometries of GML by those of the elements, as `{namespace}name`. */
  readonly geometryElements: Readonly<Record<string, string>>;
  readonly onReport: (report: GmlReadReport) => void;
}

/** The name of an element as `{namespace}name`. */
export function elementName({ name, namespace }: Located): string {
  return namespace === "" ? name : `{${namespace}}${name}`;
}

/** The geometry of GML that an element of another schema stands for, if any. */
export function standsFor(
  located: Located,
  { namespace, geometryElements }: GeometryElements,
): string | undefined {
  const name = elementName(located);
  return located.namespace !== namespace && Object.hasOwn(geometryElements, name)
    ? geometryElements[name]
    : undefined;
}

/** `element` as the element of GML called `name`. */
function renamed(element: XmlElement, name: string, scope: Scope, namespace: string): XmlElement {
  let prefix = "gml-ts";
  while (scope.has(prefix)) {
    prefix += "_";
  }
  return createElement(
    `${prefix}:${name}`,
    { ...getAttributes(element), [`xmlns:${prefix}`]: namespace },
    getChildren(element),
  );
}

/**
 * `located` with the elements in it that stand for a geometry as those of GML.
 * The types of GML have no place for their names, so each is reported.
 */
function replacedInside(located: Located, context: GeometryElements): XmlElement {
  const { element } = located;
  const children = new Map(
    locateChildren(located, context.aliases).map((child) => [child.element, child]),
  );
  let isChanged = false;
  const content = getChildren(element).map((node) => {
    const child = isXmlText(node) ? undefined : children.get(node);
    if (child === undefined) {
      return node;
    }
    const kind = standsFor(child, context);
    if (kind === undefined && child.namespace !== context.namespace) {
      return node;
    }
    if (kind !== undefined) {
      context.onReport({
        reason: "replacedElement",
        path: child.path,
        name: elementName(child),
        message: `read as a ${kind} of GML`,
      });
    }
    const inside = replacedInside(child, context);
    const next =
      kind === undefined ? inside : renamed(inside, kind, child.scope, context.namespace);
    isChanged ||= next !== node;
    return next;
  });
  return isChanged ? createElement(getTagName(element), getAttributes(element), content) : element;
}

/** A geometry with only elements of GML in it. */
export function withGmlInside(located: Located, context: GeometryElements): Located {
  return Object.keys(context.geometryElements).length === 0
    ? located
    : { ...located, element: replacedInside(located, context) };
}

/** An element that stands for a geometry, taken apart. */
export interface TakenApart {
  /** What GML knows of it, as an element of GML. */
  readonly geometry: Located;
  /** The elements that its schema adds. */
  readonly added: readonly Located[];
  /** Whether its schema adds the attribute, given as `{namespace}name`. */
  readonly isAdded: (attribute: string) => boolean;
}

/** Takes what is not of GML out of an element that stands for the geometry `kind`. */
export function takeApart(located: Located, kind: string, context: GeometryElements): TakenApart {
  const { element, scope } = located;
  const { namespace, aliases } = context;
  const added = locateChildren(located, aliases).filter((child) => child.namespace !== namespace);
  const addedElements = new Set(added.map((child) => child.element));
  const known = new Set([namespace, XLINK_NAMESPACE, XSI_NAMESPACE, XML_NAMESPACE, ""]);
  const attributes = Object.entries(getAttributes(element)).filter(
    ([name]) =>
      declaredPrefix(name) !== undefined ||
      !name.includes(":") ||
      known.has(resolve(name, scope, aliases).namespace),
  );
  const own = createElement(
    located.name,
    Object.fromEntries(attributes),
    getChildren(element).filter((node) => isXmlText(node) || !addedElements.has(node)),
  );
  return {
    geometry: { ...located, element: renamed(own, kind, scope, namespace) },
    added,
    isAdded: (attribute) => {
      const match = /^\{(.*)\}/.exec(attribute);
      return match !== null && !known.has(match[1] ?? "");
    },
  };
}
