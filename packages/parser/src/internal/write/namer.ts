/** Gives names their prefixes, and collects the declarations that the root element needs. */
import { XLINK_NAMESPACE, XML_NAMESPACE, XSI_NAMESPACE } from "../namespaces.js";

const NAME = /^[\p{L}_][\p{L}\p{N}\p{M}._·-]*$/u;
const RESERVED = new Set(["xlink", "xml", "xmlns", "xsi"]);

export interface Namer {
  /** The name of an element as it is written. */
  readonly element: (namespace: string, name: string) => string;
  /** The name of an attribute as it is written, from `{namespace}name`. */
  readonly attribute: (name: string) => string;
  /** Has the root declare `prefix`, unless it stands for another namespace there. Returns whether it does. */
  readonly declare: (prefix: string, namespace: string) => boolean;
  /** Whether the root has a default namespace. */
  readonly hasDefault: boolean;
  /** The declarations for all names so far. */
  readonly declarations: () => Record<string, string>;
}

function checked(name: string): string {
  // A name with a prefix that its document did not declare is kept with it.
  const parts = name.split(":");
  if (parts.length > 2 || !parts.every((part) => NAME.test(part))) {
    throw new TypeError(`"${name}" is not a name in XML`);
  }
  return name;
}

const qualified = (prefix: string, name: string): string =>
  prefix === "" ? name : `${prefix}:${name}`;

export function createNamer(
  gml: string,
  prefix: string,
  hints: Readonly<Record<string, string>>,
): Namer {
  if (prefix !== "" && (!NAME.test(prefix) || RESERVED.has(prefix))) {
    throw new TypeError(`"${prefix}" cannot be the prefix of GML`);
  }
  const known = new Map([
    [prefix, gml],
    ["gml", gml],
    ["xlink", XLINK_NAMESPACE],
    ["xsi", XSI_NAMESPACE],
  ]);
  for (const [hint, namespace] of Object.entries(hints)) {
    if (NAME.test(hint) && !RESERVED.has(hint) && !known.has(hint) && namespace !== "") {
      known.set(hint, namespace);
    }
  }
  const used = new Set<string>();

  /** A prefix for `namespace`. An attribute needs one that is not empty. */
  function prefixOf(namespace: string, mayBeEmpty: boolean): string {
    if (namespace === XML_NAMESPACE) {
      return "xml";
    }
    let found = [...known].find(([key, value]) => value === namespace && (mayBeEmpty || key))?.[0];
    if (found === undefined) {
      let index = 1;
      while (known.has(`ns${index}`)) {
        index += 1;
      }
      found = `ns${index}`;
      known.set(found, namespace);
    }
    used.add(found);
    return found;
  }

  return {
    hasDefault: prefix === "",
    element(namespace, name) {
      checked(name);
      if (namespace === "") {
        if (prefix === "") {
          throw new TypeError(`GML needs a prefix, since <${name}> has no namespace`);
        }
        return name;
      }
      return qualified(prefixOf(namespace, true), name);
    },
    attribute(name) {
      const match = /^\{(.*)\}(.*)$/.exec(name);
      return match === null
        ? checked(name)
        : qualified(prefixOf(match[1] ?? "", false), checked(match[2] ?? ""));
    },
    declare(at, namespace) {
      if (at !== "" && !known.has(at)) {
        known.set(at, namespace);
      }
      if (known.get(at) !== namespace) {
        return false;
      }
      used.add(at);
      return true;
    },
    declarations: () =>
      Object.fromEntries(
        [...known]
          .filter(([key]) => used.has(key))
          .map(([key, value]) => [key === "" ? "xmlns" : `xmlns:${key}`, value]),
      ),
  };
}
