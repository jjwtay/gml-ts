/** Reads the features of a document, and gives its geometries to the generated parsers. */
import { getChildren, isXmlText, XmlDataError } from "@xmlez/adapter";
import type { XmlDocument, XmlElement, XmlReadOptions } from "@xmlez/adapter";

import type {
  GmlBoundedBy,
  GmlContent,
  GmlDocumentContent,
  GmlFeature,
  GmlFeatureCollection,
  GmlGeometryContent,
  GmlProperty,
  GmlVersion,
  ParseGmlVersionOptions,
} from "../../types.js";
import {
  GML_NAMESPACE,
  GML32_NAMESPACE,
  isWfs,
  WFS20_NAMESPACE,
  XLINK_NAMESPACE,
  XSI_NAMESPACE,
} from "../namespaces.js";
import { defaultReadOptions, xmlReadOptions } from "../read-options.js";
import { ServiceExceptionError } from "../service-exception.js";
import { forGeometry, type Reader, type VersionReaders } from "../support.js";
import { attributesOf, type Located, locateChildren, locateRoot, textOf } from "./element.js";
import {
  elementName,
  type GeometryElements,
  standsFor,
  takeApart,
  withGmlInside,
} from "./geometry-elements.js";
import { isCollectionName, isMemberName, isOtherMemberName } from "./members.js";
import type { Part } from "./part.js";
import { standalone, withScope } from "./raw.js";
import type { Scope } from "./scope.js";
import { serviceExceptionsOf } from "./service-exception.js";

interface Context<V extends GmlVersion> extends GeometryElements {
  readonly support: VersionReaders<V>;
  readonly options: XmlReadOptions;
  /** Collects the prefixes of the names that were read. */
  readonly prefixes: Map<string, string>;
  /** Whether an element is a feature, for those that were looked at. */
  readonly features: WeakMap<XmlElement, boolean>;
  /** What the document goes on with, when it is not the first of its source. */
  readonly part: Part | undefined;
}

/** The scope of a document that declares nothing. */
export function baseScope(options: ParseGmlVersionOptions, gml: string): Scope {
  const { undeclaredPrefixes } = options.read ?? defaultReadOptions;
  return new Map(
    undeclaredPrefixes === "wellKnown"
      ? [
          ["gml", gml],
          ["xlink", XLINK_NAMESPACE],
          ["xsi", XSI_NAMESPACE],
        ]
      : [],
  );
}

const isBlank = (text: string): boolean => text.trim() === "";

/** The name of an element as a part of the result, without its prefix. */
function named<V extends GmlVersion>(located: Located, context: Context<V>) {
  const { name, namespace, prefix } = located;
  const known = [context.support.namespace, XLINK_NAMESPACE, XSI_NAMESPACE, ""];
  if (prefix !== "" && !known.includes(namespace) && !context.prefixes.has(prefix)) {
    context.prefixes.set(prefix, namespace);
  }
  return { name, namespace };
}

/** The context to read an element in: what an earlier document had too was reported there. */
function contextFor<V extends GmlVersion>({ element }: Located, context: Context<V>): Context<V> {
  return context.part?.repeated.has(element) ? { ...context, onReport: () => {} } : context;
}

/** `attributes`, unless there are none. */
function others(attributes: Readonly<Record<string, string>>) {
  return Object.keys(attributes).length === 0 ? {} : { attributes };
}

/** Takes the id out of the attributes of a feature. */
function identified<V extends GmlVersion>(located: Located, { aliases, support }: Context<V>) {
  const attributes = attributesOf(located, aliases);
  const key = [`{${support.namespace}}id`, "fid"].find((name) => Object.hasOwn(attributes, name));
  const id = key === undefined ? undefined : attributes[key];
  if (key !== undefined) {
    delete attributes[key];
  }
  return { ...(id === undefined ? {} : { id }), ...others(attributes) };
}

/** Has a generated parser read an element. Its paths are made those of the whole document. */
function readWith<T, V extends GmlVersion>(
  reader: Reader<T>,
  { element, scope, path }: Located,
  { aliases, options, onReport }: Context<V>,
): T {
  const whole = (inner: string): string => path + inner.replace(/^\/[^/]*/, "");
  const document: XmlDocument = [withScope(element, scope)];
  try {
    return reader.parse(
      "",
      { parse: () => document, serialize: () => "" },
      {
        ...options,
        namespaceAliases: aliases,
        onReport: (report) => onReport({ ...report, path: whole(report.path) }),
      },
    );
  } catch (error) {
    if (error instanceof XmlDataError) {
      throw new XmlDataError(whole(error.path), error.reason, { cause: error });
    }
    throw error;
  }
}

/** What `read` gives, or `undefined` after a report when it cannot be read and errors are reported. */
function unlessInvalid<T, V extends GmlVersion>(
  located: Located,
  { options, onReport }: Context<V>,
  read: () => T,
): T | undefined {
  try {
    return read();
  } catch (error) {
    if (options.errors !== "report" || !(error instanceof XmlDataError)) {
      throw error;
    }
    onReport({
      reason: "invalid",
      path: error.path,
      name: elementName(located),
      message: error.reason,
      error,
    });
    return undefined;
  }
}

/** Whether an element is a geometry, of GML or going by the option `geometryElements`. */
function isGeometry<V extends GmlVersion>(located: Located, context: Context<V>): boolean {
  return located.namespace === context.support.namespace
    ? forGeometry(context.support, located.name) !== undefined
    : standsFor(located, context) !== undefined;
}

/** Reads an element that is a geometry, with what another schema adds to it. */
function readGeometry<V extends GmlVersion>(
  located: Located,
  context: Context<V>,
): Omit<GmlGeometryContent<V>, "kind"> {
  const { support, aliases } = context;
  const kind = standsFor(located, context);
  const reader = forGeometry(support, kind ?? located.name);
  if (reader === undefined) {
    throw new TypeError(`GML ${support.version} has no geometry "${kind ?? located.name}"`);
  }
  if (kind === undefined) {
    return { geometry: readWith(reader, withGmlInside(located, context), context) };
  }
  const { geometry, added, isAdded } = takeApart(located, kind, context);
  const attributes = Object.entries(attributesOf(located, aliases)).filter(([name]) =>
    isAdded(name),
  );
  return {
    geometry: readWith(reader, withGmlInside(geometry, context), context),
    element: {
      ...named(located, context),
      ...others(Object.fromEntries(attributes)),
      ...(added.length === 0
        ? {}
        : { properties: added.map((child) => readProperty(child, context)) }),
    },
  };
}

/** What a property has in it: one geometry, only features, or anything else. */
function contentKind<V extends GmlVersion>(
  property: Located,
  children: readonly Located[],
  context: Context<V>,
): "geometry" | "features" | "other" {
  const [first] = children;
  if (first === undefined || !isBlank(textOf(property.element))) {
    return "other";
  }
  if (children.length === 1 && isGeometry(first, context)) {
    return "geometry";
  }
  return children.every((child) => isFeature(child, context)) ? "features" : "other";
}

/**
 * Whether an element in a property is a feature: one that is no geometry, not of GML and has
 * an id, or a property with a geometry or a feature. The surfaces of a building in
 * CityGML often have no id, and its solid has links to the polygons in them.
 */
function isFeature<V extends GmlVersion>(located: Located, context: Context<V>): boolean {
  const { element, namespace } = located;
  if (
    namespace === GML_NAMESPACE ||
    namespace === GML32_NAMESPACE ||
    standsFor(located, context) !== undefined
  ) {
    return false;
  }
  const known = context.features.get(element);
  if (known !== undefined) {
    return known;
  }
  const result =
    identified(located, context).id !== undefined ||
    (isBlank(textOf(element)) &&
      locateChildren(located, context.aliases).some(
        (child) => contentKind(child, locateChildren(child, context.aliases), context) !== "other",
      ));
  context.features.set(element, result);
  return result;
}

function readProperty<V extends GmlVersion>(located: Located, context: Context<V>): GmlProperty<V> {
  const { element, scope } = located;
  const base = {
    ...named(located, context),
    ...others(attributesOf(located, context.aliases)),
  };
  const children = locateChildren(located, context.aliases);
  const text = textOf(element);
  const [first] = children;
  if (first === undefined) {
    return { kind: "text", ...base, text };
  }
  const kind = contentKind(located, children, context);
  if (kind === "features") {
    return {
      kind,
      ...base,
      features: children.map((child) => readFeature(child, context)),
    };
  }
  if (kind === "geometry") {
    const geometry = unlessInvalid(first, context, () => readGeometry(first, context));
    if (geometry !== undefined) {
      return { kind, ...base, ...geometry };
    }
  }
  const content = getChildren(element).filter(
    (node) => !isXmlText(node) || !isBlank(node["#text"]) || !isBlank(text),
  );
  return {
    kind: "xml",
    ...base,
    content: content.map((node) => (isXmlText(node) ? node : standalone(node, scope))),
  };
}

/**
 * Whether `child` has the bounds of `parent`. A collection of WFS 2.0 has them in
 * an element of its own namespace, with the same content.
 */
function isBounds<V extends GmlVersion>(
  parent: Located,
  child: Located,
  { support }: Context<V>,
): boolean {
  return (
    child.name === "boundedBy" &&
    (child.namespace === support.namespace ||
      (child.namespace === WFS20_NAMESPACE && parent.namespace === WFS20_NAMESPACE))
  );
}

function readBounds<V extends GmlVersion>(
  located: Located,
  context: Context<V>,
): GmlBoundedBy<V> | undefined {
  const { support, aliases } = context;
  const asGml = { ...context, aliases: { ...aliases, [WFS20_NAMESPACE]: support.namespace } };
  return unlessInvalid(located, context, () => readWith(support.boundedBy, located, asGml));
}

/** Whether an element says that it has no value, which its attributes tell more of. */
function isNil<V extends GmlVersion>(located: Located, { aliases }: Context<V>): boolean {
  const nil = attributesOf(located, aliases)[`{${XSI_NAMESPACE}}nil`]?.trim();
  return nil === "true" || nil === "1";
}

/**
 * Reports bounds that come after members which an earlier document had. Those
 * members, and the ones in later documents, were read without them.
 */
function reportLateBounds<V extends GmlVersion>(
  parent: Located,
  bounds: Located | undefined,
  { part, onReport }: Context<V>,
): void {
  const continued = part?.continued.get(parent.element);
  if (part === undefined || continued === undefined) {
    return;
  }
  const isLate =
    bounds === undefined ? continued.before.has("boundedBy") : !part.repeated.has(bounds.element);
  const path = `${parent.path}/boundedBy`;
  if (isLate && !part.lateBounds.has(path)) {
    part.lateBounds.add(path);
    onReport({
      reason: "lateBounds",
      path,
      message: "the bounds come after members, and only the document that they are in has them",
    });
  }
}

/** Reads the children of a feature or collection: its bounds and its properties. */
function readProperties<V extends GmlVersion>(
  parent: Located,
  children: readonly Located[],
  context: Context<V>,
): { readonly boundedBy?: GmlBoundedBy<V>; readonly properties: readonly GmlProperty<V>[] } {
  const { onReport } = context;
  if (!isBlank(textOf(parent.element))) {
    onReport({ reason: "unknownText", path: parent.path, message: "unknown text" });
  }
  let boundedBy: GmlBoundedBy<V> | undefined;
  let bounds: Located | undefined;
  const properties: GmlProperty<V>[] = [];
  for (const child of children) {
    if (boundedBy === undefined && isBounds(parent, child, context) && !isNil(child, context)) {
      boundedBy = readBounds(child, contextFor(child, context));
      if (boundedBy !== undefined) {
        bounds = child;
        continue;
      }
    }
    properties.push(readProperty(child, contextFor(child, context)));
  }
  reportLateBounds(parent, bounds, context);
  return { ...(boundedBy === undefined ? {} : { boundedBy }), properties };
}

function readFeature<V extends GmlVersion>(located: Located, context: Context<V>): GmlFeature<V> {
  return {
    kind: "Feature",
    ...named(located, context),
    ...identified(located, context),
    ...readProperties(located, locateChildren(located, context.aliases), context),
  };
}

/** Whether `child` is an element that has members of its collection in it. */
function isMember<V extends GmlVersion>(child: Located, context: Context<V>): boolean {
  const { namespace } = child;
  if (namespace === context.support.namespace || isWfs(namespace)) {
    return isMemberName(child, [context.support.namespace]);
  }
  const inside = locateChildren(child, context.aliases);
  return (
    isOtherMemberName(child) &&
    inside.length > 0 &&
    inside.every((element) => isFeature(element, context))
  );
}

type Member<V extends GmlVersion> = GmlFeatureCollection<V>["members"][number];

function readMembers<V extends GmlVersion>(wrapper: Located, context: Context<V>): Member<V>[] {
  const continued = context.part?.continued.get(wrapper.element);
  const inside = locateChildren(wrapper, context.aliases, continued);
  const attributes = attributesOf(wrapper, context.aliases);
  const hrefKey = `{${XLINK_NAMESPACE}}href`;
  const href = attributes[hrefKey];
  const isReference = inside.length === 0 && href !== undefined;
  for (const name of Object.keys(attributes)) {
    // The type of a link is always the same.
    const isKept = (isReference && name === hrefKey) || name === `{${XLINK_NAMESPACE}}type`;
    if (!isKept && continued === undefined) {
      const path = `${wrapper.path}/@${name.replace(/^\{.*\}/, "")}`;
      context.onReport({ reason: "unknownAttribute", path, name, message: "unknown attribute" });
    }
  }
  if (!isBlank(textOf(wrapper.element))) {
    context.onReport({ reason: "unknownText", path: wrapper.path, message: "unknown text" });
  }
  return isReference
    ? [{ kind: "FeatureReference", href }]
    : inside.map((element) => readObject(element, context));
}

/** Reads an element that is a feature, or a collection of them. */
function readObject<V extends GmlVersion>(
  located: Located,
  context: Context<V>,
): GmlFeature<V> | GmlFeatureCollection<V> {
  const continued = context.part?.continued.get(located.element);
  const children = locateChildren(located, context.aliases, continued);
  const wrappers = children.filter((child) => isMember(child, context));
  const [wrapper] = wrappers;
  if (wrapper === undefined && continued === undefined && !isCollectionName(located)) {
    return readFeature(located, context);
  }
  const rest = children.filter((child) => !wrappers.includes(child));
  const { properties, ...bounds } = readProperties(located, rest, context);
  return {
    kind: "FeatureCollection",
    ...named(located, context),
    ...identified(located, context),
    ...bounds,
    ...(properties.length === 0 ? {} : { properties }),
    ...(wrapper === undefined ? {} : { memberElement: named(wrapper, context) }),
    members: wrappers.flatMap((element) => readMembers(element, context)),
  };
}

function readContent<V extends GmlVersion>(root: Located, context: Context<V>): GmlContent<V> {
  return isGeometry(root, context)
    ? { kind: "Geometry", ...readGeometry(root, context) }
    : readObject(root, context);
}

/**
 * Reads a document as the version of `support`. With `force` the namespaces of
 * the other versions are read as that of this one. A document that goes on from
 * another one has a `part`.
 */
export function readXml<V extends GmlVersion>(
  document: XmlDocument,
  support: VersionReaders<V>,
  options: ParseGmlVersionOptions = {},
  force = false,
  part?: Part,
): GmlDocumentContent<V> {
  if (options.errors === "report" && options.onReport === undefined) {
    throw new TypeError('errors: "report" needs the option onReport');
  }
  const read = options.read ?? defaultReadOptions;
  const other = support.namespace === GML_NAMESPACE ? GML32_NAMESPACE : GML_NAMESPACE;
  const aliases = Object.fromEntries(
    Object.entries({
      ...read.namespaceAliases,
      ...(force ? { [other]: support.namespace } : {}),
    }).map(([from, to]) => [from, force && to === other ? support.namespace : to]),
  );
  const context: Context<V> = {
    support,
    namespace: support.namespace,
    aliases,
    geometryElements: options.geometryElements ?? {},
    options: xmlReadOptions(options),
    onReport: options.onReport ?? (() => {}),
    prefixes: new Map(),
    features: new WeakMap(),
    part,
  };
  const root = locateRoot(document[0], baseScope(options, support.namespace), aliases);
  const exceptions =
    options.serviceExceptions === "feature" ? undefined : serviceExceptionsOf(root, aliases);
  if (exceptions !== undefined) {
    throw new ServiceExceptionError(exceptions);
  }
  const content = readContent(root, context);
  return {
    content,
    ...(context.prefixes.size === 0 ? {} : { namespaces: Object.fromEntries(context.prefixes) }),
  };
}
