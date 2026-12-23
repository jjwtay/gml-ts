/** An element with all that is needed to read it: its name, its scope and its path. */
import { getAttributes, getChildren, getTagName, isXmlText } from "@xmlez/adapter";
import type { XmlElement } from "@xmlez/adapter";

import { declaredPrefix, type Name, resolve, type Scope, scopeOf } from "./scope.js";

export interface Located extends Name {
  readonly element: XmlElement;
  /** The scope inside of the element, with its own declarations. */
  readonly scope: Scope;
  /** Where it is, for errors and reports. */
  readonly path: string;
}

export type Aliases = Readonly<Record<string, string>>;

/** The root element of a document, in the scope `base`. */
export function locateRoot(element: XmlElement, base: Scope, aliases: Aliases): Located {
  const scope = scopeOf(element, base);
  const name = resolve(getTagName(element), scope, aliases);
  return { ...name, element, scope, path: `/${name.name}` };
}

/** The elements directly in `parent`. */
export function locateChildren(parent: Located, aliases: Aliases): Located[] {
  const children = getChildren(parent.element).flatMap((node) => {
    if (isXmlText(node)) {
      return [];
    }
    const scope = scopeOf(node, parent.scope);
    return [{ ...resolve(getTagName(node), scope, aliases), element: node, scope }];
  });
  const totals = new Map<string, number>();
  for (const { name } of children) {
    totals.set(name, (totals.get(name) ?? 0) + 1);
  }
  const seen = new Map<string, number>();
  return children.map((child) => {
    const index = seen.get(child.name) ?? 0;
    seen.set(child.name, index + 1);
    const suffix = totals.get(child.name) === 1 ? "" : `[${index}]`;
    return { ...child, path: `${parent.path}/${child.name}${suffix}` };
  });
}

/** The attributes of an element as `{namespace}name`, without namespace declarations. */
export function attributesOf(
  { element, scope }: Located,
  aliases: Aliases,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(getAttributes(element)).flatMap(([qualified, value]) => {
      if (declaredPrefix(qualified) !== undefined) {
        return [];
      }
      // The default namespace is not that of attributes.
      if (!qualified.includes(":")) {
        return [[qualified, value]];
      }
      const { name, namespace } = resolve(qualified, scope, aliases);
      return [[namespace === "" ? name : `{${namespace}}${name}`, value]];
    }),
  );
}

/** The text directly in `element`. */
export function textOf(element: XmlElement): string {
  return getChildren(element)
    .map((node) => (isXmlText(node) ? node["#text"] : ""))
    .join("");
}
