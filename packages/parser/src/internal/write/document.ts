/** Writes the features of a document, and has the generated builders write its geometries. */
import {
  createElement,
  createText,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
} from "@xmlez/adapter";
import type { XmlAdapter, XmlDocument, XmlElement, XmlNode } from "@xmlez/adapter";

import type {
  BuildGmlOptions,
  GmlContent,
  GmlDocumentContent,
  GmlFeature,
  GmlFeatureCollection,
  GmlGeometryContent,
  GmlProperty,
  GmlVersion,
} from "../../types.js";
import { WFS20_NAMESPACE, XLINK_NAMESPACE } from "../namespaces.js";
import { withoutDeclarations } from "../read/raw.js";
import { usedPrefixes } from "../read/scope.js";
import { forGeometry, type VersionWriters, type Writer } from "../support.js";
import { createNamer, type Namer } from "./namer.js";

interface Context<V extends GmlVersion> {
  readonly support: VersionWriters<V>;
  readonly namer: Namer;
  readonly prefix: string;
}

/** Properties of every GML object that come before `gml:boundedBy`. */
const BEFORE_BOUNDS = new Set([
  "metaDataProperty",
  "description",
  "descriptionReference",
  "identifier",
  "name",
]);
/** What a collection of WFS 2.0 has after its members. */
const AFTER_MEMBERS = new Set(["additionalObjects", "truncatedResponse"]);

/** Moves the declarations of `element` to the root, where they can be. */
function hoisted(element: XmlElement, namer: Namer): XmlElement {
  const used = new Set(usedPrefixes(element));
  return withoutDeclarations(
    element,
    (prefix, namespace) => !used.has(prefix) || namer.declare(prefix, namespace),
  );
}

/** Has a generated builder write `value`, as an element and not as text. */
function writeWith<T, V extends GmlVersion>(
  writer: Writer<T>,
  value: T,
  { support, namer, prefix }: Context<V>,
): XmlElement {
  let written: XmlDocument | undefined;
  const capture: XmlAdapter = {
    parse() {
      throw new Error("a builder does not parse");
    },
    serialize(document) {
      written = document;
      return "";
    },
  };
  writer.build(value, capture, { prefixes: { [support.namespace]: prefix } });
  if (written === undefined) {
    throw new Error("the builder wrote nothing");
  }
  return hoisted(written[0], namer);
}

function writeGeometry<V extends GmlVersion>(
  { geometry, element }: Omit<GmlGeometryContent<V>, "kind">,
  context: Context<V>,
): XmlElement {
  const writer = forGeometry(context.support, geometry.kind);
  if (writer === undefined) {
    throw new TypeError(`GML ${context.support.version} has no geometry "${geometry.kind}"`);
  }
  const written = writeWith(writer, geometry, context);
  if (element === undefined) {
    return written;
  }
  const { name, namespace, attributes, properties = [] } = element;
  return createElement(
    context.namer.element(namespace, name),
    { ...getAttributes(written), ...writeAttributes(attributes, context.namer) },
    [...getChildren(written), ...properties.map((property) => writeProperty(property, context))],
  );
}

function writeRaw(node: XmlNode, namer: Namer): XmlNode {
  if (isXmlText(node)) {
    return node;
  }
  const attributes = getAttributes(node);
  const isBare = !getTagName(node).includes(":") && attributes["xmlns"] === undefined;
  return isBare && namer.hasDefault
    ? hoisted(
        createElement(getTagName(node), { xmlns: "", ...attributes }, getChildren(node)),
        namer,
      )
    : hoisted(node, namer);
}

function writeAttributes(
  attributes: Readonly<Record<string, string>> | undefined,
  namer: Namer,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(attributes ?? {}).map(([name, value]) => [namer.attribute(name), value]),
  );
}

function writeProperty<V extends GmlVersion>(
  property: GmlProperty<V>,
  context: Context<V>,
): XmlElement {
  const { namer } = context;
  const contentOf = (): readonly XmlNode[] => {
    switch (property.kind) {
      case "text":
        return property.text === "" ? [] : [createText(property.text)];
      case "geometry":
        return [writeGeometry(property, context)];
      case "features":
        return property.features.map((feature) => writeObject(feature, context));
      case "xml":
        return property.content.map((node) => writeRaw(node, namer));
    }
  };
  return createElement(
    namer.element(property.namespace, property.name),
    writeAttributes(property.attributes, namer),
    contentOf(),
  );
}

function writeMembers<V extends GmlVersion>(
  { members, memberElement, namespace }: GmlFeatureCollection<V>,
  context: Context<V>,
): XmlElement[] {
  const { namer, support } = context;
  const wrapper =
    memberElement ??
    (namespace === WFS20_NAMESPACE
      ? { name: "member", namespace }
      : { name: "featureMember", namespace: support.namespace });
  const wrap = (name: string, content: readonly XmlNode[], attributes = {}): XmlElement =>
    createElement(namer.element(wrapper.namespace, name), attributes, content);
  // One element holds all members, but each reference needs one of its own.
  const isShared = wrapper.name === "featureMembers";
  const single = isShared ? "featureMember" : wrapper.name;
  const written = members.map((member) =>
    member.kind === "FeatureReference"
      ? {
          reference: wrap(single, [], {
            [namer.attribute(`{${XLINK_NAMESPACE}}href`)]: member.href,
          }),
        }
      : { object: writeObject(member, context) },
  );
  if (!isShared) {
    return written.map(({ reference, object }) => reference ?? wrap(single, [object]));
  }
  const objects = written.flatMap(({ object }) => (object === undefined ? [] : [object]));
  return [
    ...written.flatMap(({ reference }) => (reference === undefined ? [] : [reference])),
    ...(objects.length === 0 ? [] : [wrap(wrapper.name, objects)]),
  ];
}

/** Writes the bounds of `object`, which WFS 2.0 has in its own namespace. */
function writeBounds<V extends GmlVersion>(
  { namespace, boundedBy }: GmlFeature<V> | GmlFeatureCollection<V>,
  context: Context<V>,
): XmlElement[] {
  if (boundedBy === undefined) {
    return [];
  }
  const written = writeWith(context.support.boundedBy, boundedBy, context);
  return [
    namespace === WFS20_NAMESPACE
      ? createElement(
          context.namer.element(namespace, "boundedBy"),
          getAttributes(written),
          getChildren(written),
        )
      : written,
  ];
}

function writeObject<V extends GmlVersion>(
  object: GmlFeature<V> | GmlFeatureCollection<V>,
  context: Context<V>,
): XmlElement {
  const { namer, support } = context;
  const { id } = object;
  const idName = support.version === "2" ? "fid" : `{${support.namespace}}id`;
  const properties = object.properties ?? [];
  const isGml = ({ name, namespace }: GmlProperty<V>): boolean =>
    namespace === support.namespace && BEFORE_BOUNDS.has(name);
  const isLast = ({ name }: GmlProperty<V>): boolean =>
    object.kind === "FeatureCollection" && AFTER_MEMBERS.has(name);
  const firstOther = properties.findIndex((property) => !isGml(property));
  const split = firstOther === -1 ? properties.length : firstOther;
  const write = (property: GmlProperty<V>): XmlElement => writeProperty(property, context);
  const rest = properties.slice(split);
  return createElement(
    namer.element(object.namespace, object.name),
    {
      ...(id === undefined ? {} : { [namer.attribute(idName)]: id }),
      ...writeAttributes(object.attributes, namer),
    },
    [
      ...properties.slice(0, split).map(write),
      ...writeBounds(object, context),
      ...rest.filter((property) => !isLast(property)).map(write),
      ...(object.kind === "FeatureCollection" ? writeMembers(object, context) : []),
      ...rest.filter(isLast).map(write),
    ],
  );
}

function writeContent<V extends GmlVersion>(
  content: GmlContent<V>,
  context: Context<V>,
): XmlElement {
  return content.kind === "Geometry"
    ? writeGeometry(content, context)
    : writeObject(content, context);
}

/** Writes a document of the version of `support` as XML. */
export function writeXml<V extends GmlVersion>(
  { content, namespaces }: GmlDocumentContent<V>,
  support: VersionWriters<V>,
  adapter: XmlAdapter,
  { prefix = "gml" }: BuildGmlOptions = {},
): string {
  const namer = createNamer(support.namespace, prefix, namespaces ?? {});
  const root = writeContent(content, { support, namer, prefix });
  return adapter.serialize([
    createElement(
      getTagName(root),
      { ...namer.declarations(), ...getAttributes(root) },
      getChildren(root),
    ),
  ]);
}
