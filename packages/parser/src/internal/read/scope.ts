/** Names of elements and attributes in the namespaces that a document declares. */
import { getAttributes, getChildren, getTagName, isXmlText } from "@xmlez/adapter";
import type { XmlElement, XmlNode } from "@xmlez/adapter";

import { XML_NAMESPACE } from "../namespaces.js";

/** The namespace of each prefix. That of `""` is the default namespace. */
export type Scope = ReadonlyMap<string, string>;

/** A name in a namespace, which is `""` for none. */
export interface Name {
  readonly name: string;
  readonly namespace: string;
  readonly prefix: string;
}

const DECLARATION = /^xmlns(?::(.+))?$/;

/** The prefix that the attribute called `name` declares, or `undefined` when it is another attribute. */
export function declaredPrefix(name: string): string | undefined {
  const match = DECLARATION.exec(name);
  return match === null ? undefined : (match[1] ?? "");
}

/** The scope inside of `element`, which is in the scope `parent`. */
export function scopeOf(element: XmlElement, parent: Scope): Scope {
  const declared = Object.entries(getAttributes(element)).flatMap(([name, value]) => {
    const prefix = declaredPrefix(name);
    return prefix === undefined ? [] : [[prefix, value.trim()] as const];
  });
  return declared.length === 0 ? parent : new Map([...parent, ...declared]);
}

/** Splits `prefix:name`. The prefix of a name without one is `""`. */
export function splitName(qualified: string): readonly [prefix: string, name: string] {
  const colon = qualified.indexOf(":");
  return colon === -1 ? ["", qualified] : [qualified.slice(0, colon), qualified.slice(colon + 1)];
}

/**
 * The name `qualified` in `scope`, with the namespace that `aliases` has for its
 * own. With a prefix that is not declared it has no namespace and keeps the prefix.
 */
export function resolve(
  qualified: string,
  scope: Scope,
  aliases: Readonly<Record<string, string>>,
): Name {
  const [prefix, name] = splitName(qualified);
  const namespace = prefix === "xml" ? XML_NAMESPACE : scope.get(prefix);
  if (namespace === undefined) {
    return prefix === ""
      ? { name, namespace: aliasOf("", aliases), prefix }
      : { name: qualified, namespace: "", prefix: "" };
  }
  return { name, namespace: aliasOf(namespace, aliases), prefix };
}

function aliasOf(namespace: string, aliases: Readonly<Record<string, string>>): string {
  return (Object.hasOwn(aliases, namespace) ? aliases[namespace] : undefined) ?? namespace;
}

/** The prefixes in a value that can be a qualified name, or a list of them. */
function* prefixesIn(value: string): Generator<string> {
  for (const [, prefix] of value.matchAll(/(?:^|\s)([\p{L}_][\p{L}\p{N}._-]*):/gu)) {
    if (prefix !== undefined) {
      yield prefix;
    }
  }
}

/** The prefixes that `node` uses in names, or can use in values. That of an element without one is `""`. */
export function* usedPrefixes(node: XmlNode): Generator<string> {
  if (isXmlText(node)) {
    yield* prefixesIn(node["#text"]);
    return;
  }
  yield splitName(getTagName(node))[0];
  for (const [name, value] of Object.entries(getAttributes(node))) {
    if (declaredPrefix(name) === undefined) {
      const [prefix] = splitName(name);
      if (prefix !== "") {
        yield prefix;
      }
      yield* prefixesIn(value);
    }
  }
  for (const child of getChildren(node)) {
    yield* usedPrefixes(child);
  }
}
