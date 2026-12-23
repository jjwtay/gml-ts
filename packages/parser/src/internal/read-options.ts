import type { XmlReadOptions } from "@xmlez/adapter";

import type { GmlReadOptions, ParseGmlVersionOptions } from "../types.js";
import { GML_NAMESPACE, GML32_NAMESPACE } from "./namespaces.js";

/**
 * How {@link parseGml} reads a document unless told otherwise, forgiving the
 * ways real files differ from the schema:
 *
 * - The GML namespaces are also read when written with `https`.
 * - The prefixes `gml`, `xlink` and `xsi` do not have to be declared.
 * - `TRUE` and `False` are read as booleans.
 * - A number, a boolean or a word of a list that is empty is left out.
 * - A whole number that a `number` cannot hold is rounded.
 *
 * The object is frozen. Spread it to read with one of the options changed.
 *
 * @example
 * ```ts
 * parseGml(xml, adapter, { read: { ...defaultReadOptions, emptyScalars: "error" } });
 * ```
 */
export const defaultReadOptions: Readonly<Required<GmlReadOptions>> = Object.freeze({
  namespaceAliases: Object.freeze({
    "https://www.opengis.net/gml": GML_NAMESPACE,
    "https://www.opengis.net/gml/3.2": GML32_NAMESPACE,
  }),
  undeclaredPrefixes: "wellKnown",
  booleans: "ignoreCase",
  emptyScalars: "absent",
  inexactIntegers: "round",
  preferElements: Object.freeze([]),
});

/**
 * Reads geometries only as the schema has them, and names only as the document
 * declares them. The object is frozen.
 *
 * @example
 * ```ts
 * parseGml(xml, adapter, { read: strictReadOptions });
 * ```
 */
export const strictReadOptions: Readonly<Required<GmlReadOptions>> = Object.freeze({
  namespaceAliases: Object.freeze({}),
  undeclaredPrefixes: "unknown",
  booleans: "exact",
  emptyScalars: "error",
  inexactIntegers: "error",
  preferElements: Object.freeze([]),
});

/** The options for a generated parser. */
export function xmlReadOptions({
  read = defaultReadOptions,
  errors,
}: ParseGmlVersionOptions): XmlReadOptions {
  const { undeclaredPrefixes: _own, ...options } = read;
  return { ...options, ...(errors === undefined ? {} : { errors }) };
}
