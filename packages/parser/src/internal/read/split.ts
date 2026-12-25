/** Reads a source in parts: documents that are complete, with some of its members each. */
import { splitXml, XmlDataError, XmlParseError } from "@xmlez/adapter";
import type {
  SplitXmlOptions,
  XmlAdapter,
  XmlDocument,
  XmlInput,
  XmlSlice,
  XmlStart,
} from "@xmlez/adapter";

import type { GmlContent, ParseGmlVersionStreamOptions } from "../../types.js";
import { GML_NAMESPACE } from "../namespaces.js";
import { defaultReadOptions } from "../read-options.js";
import { baseScope } from "./document.js";
import { isCollectionName, isMemberName, isOtherMemberName } from "./members.js";
import { type Part, partOf } from "./part.js";
import { type Name, resolve } from "./scope.js";

/**
 * Tells where a source can be cut: after members, and in the elements around
 * them. That goes by names, since what is in an element is not known yet.
 */
function roles(options: ParseGmlVersionStreamOptions): SplitXmlOptions["roleOf"] {
  const { namespaceAliases = {} } = options.read ?? defaultReadOptions;
  const undeclared = baseScope(options, GML_NAMESPACE);
  const nameOf = ({ name }: XmlStart): Name => {
    const [, namespace, local] = /^\{(.*)\}(.*)$/.exec(name) ?? [];
    return namespace === undefined || local === undefined
      ? resolve(name, undeclared, namespaceAliases)
      : resolve(`n:${local}`, new Map([["n", namespace]]), namespaceAliases);
  };
  return (element, parents) => {
    const name = nameOf(element);
    const parent = parents.at(-1);
    if (parent === undefined) {
      const isGeometry = Object.hasOwn(
        options.geometryElements ?? {},
        `{${name.namespace}}${name.name}`,
      );
      return isGeometry ? "part" : "enter";
    }
    // A root with the name of a member is a feature.
    if (parents.length > 1 && isMemberName(nameOf(parent))) {
      return isCollectionName(name) ? "enter" : "part";
    }
    if (isMemberName(name)) {
      return "enter";
    }
    return isOtherMemberName(name) ? "part" : "keep";
  };
}

function parsePart(adapter: XmlAdapter, { xml, continued, line, column }: XmlSlice): XmlDocument {
  try {
    return adapter.parse(xml);
  } catch (error) {
    if (continued.length === 0 || !(error instanceof XmlParseError)) {
      throw error;
    }
    const place = `in the part of the source that begins at line ${line}, column ${column}`;
    throw new XmlParseError(`${error.message}, ${place}`, { cause: error });
  }
}

/** The documents of a source, each as `read` gives it. */
export async function* readParts<T extends { readonly content: GmlContent }>(
  input: XmlInput,
  adapter: XmlAdapter,
  options: ParseGmlVersionStreamOptions,
  read: (document: XmlDocument, part: Part | undefined) => T,
): AsyncGenerator<T, void, undefined> {
  const { batchSize, maxDocumentSize } = options;
  const slices = splitXml(input, {
    roleOf: roles(options),
    ...(batchSize === undefined ? {} : { batchSize }),
    ...(maxDocumentSize === undefined ? {} : { maxDocumentSize }),
  });
  const lateBounds = new Set<string>();
  // Waits until it is known that the source ends after it: a feature is not cut.
  let feature: T | undefined;
  for await (const slice of slices) {
    if (feature?.content.kind === "Feature") {
      throw new XmlDataError(
        `/${feature.content.name}`,
        "no members that are features were found at its start, so it cannot be read in parts: give a larger batchSize, or use parseGml",
      );
    }
    const xml = parsePart(adapter, slice);
    const { continued } = slice;
    const result = read(
      xml,
      continued.length === 0 ? undefined : partOf(xml, continued, lateBounds),
    );
    if (continued.length === 0 && result.content.kind === "Feature") {
      feature = result;
    } else {
      yield result;
    }
  }
  if (feature !== undefined) {
    yield feature;
  }
}
