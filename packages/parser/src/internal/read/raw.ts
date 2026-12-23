/** Elements taken out of their document. */
import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  type XmlElement,
} from "@xmlez/adapter";

import { declaredPrefix, type Scope, usedPrefixes } from "./scope.js";

function withDeclared(element: XmlElement, prefixes: Iterable<string>, scope: Scope): XmlElement {
  const attributes = getAttributes(element);
  const missing = [...new Set(prefixes)].flatMap((prefix) => {
    const name = prefix === "" ? "xmlns" : `xmlns:${prefix}`;
    const namespace = scope.get(prefix);
    return namespace === undefined || Object.hasOwn(attributes, name)
      ? []
      : [[name, namespace] as const];
  });
  return missing.length === 0
    ? element
    : createElement(
        getTagName(element),
        { ...Object.fromEntries(missing), ...attributes },
        getChildren(element),
      );
}

/** `element` with a declaration of every prefix that is used in it, from the scope it is in. */
export function standalone(element: XmlElement, scope: Scope): XmlElement {
  return withDeclared(element, usedPrefixes(element), scope);
}

/** `element` with a declaration of every prefix of its scope, for a generated parser. */
export function withScope(element: XmlElement, scope: Scope): XmlElement {
  return withDeclared(element, scope.keys(), scope);
}

/** `element` without the declarations for which `drop` gives `true`. */
export function withoutDeclarations(
  element: XmlElement,
  drop: (prefix: string, namespace: string) => boolean,
): XmlElement {
  const kept = Object.entries(getAttributes(element)).filter(([name, value]) => {
    const prefix = declaredPrefix(name);
    return prefix === undefined || !drop(prefix, value);
  });
  return createElement(getTagName(element), Object.fromEntries(kept), getChildren(element));
}
