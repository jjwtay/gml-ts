/** What a document contains, whatever its prefixes and white space, to compare two of them. */
import { getAttributes, getChildren, getTagName, isXmlText, type XmlElement } from "@xmlez/adapter";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";

type Scope = Readonly<Record<string, string>>;

function nameOf(qualified: string, scope: Scope, isAttribute = false): string {
  const [first = "", second] = qualified.split(":");
  if (second === undefined) {
    return isAttribute ? first : `{${scope[""] ?? ""}}${first}`;
  }
  return `{${scope[first] ?? first}}${second}`;
}

/** Numbers can be written in several ways: `1.0` and `1`. */
function normal(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .map((word) => (/^[+-]?[\d.]+(?:e[+-]?\d+)?$/i.test(word) ? String(Number(word)) : word))
    .join(" ");
}

function* partsOf(element: XmlElement, parent: Scope): Generator<string> {
  const attributes = Object.entries(getAttributes(element));
  const scope = { ...parent };
  for (const [name, value] of attributes) {
    if (name === "xmlns" || name.startsWith("xmlns:")) {
      scope[name.slice(6)] = value;
    }
  }
  const name = nameOf(getTagName(element), scope);
  yield name;
  for (const [attribute, value] of attributes) {
    if (!attribute.startsWith("xmlns")) {
      yield `${name} ${nameOf(attribute, scope, true)}=${normal(value)}`;
    }
  }
  for (const node of getChildren(element)) {
    if (!isXmlText(node)) {
      yield* partsOf(node, scope);
    } else if (node["#text"].trim() !== "") {
      yield `${name} ${normal(node["#text"])}`;
    }
  }
}

/** Every element, attribute and text of `xml`, in the order of their names and values. */
export function contentOf(xml: string): string[] {
  return [...partsOf(fastXmlParserAdapter.parse(xml)[0], {})].toSorted();
}
