/** What is known of a document that goes on from another one, as `splitXml` cuts them. */
import { getChildren, isXmlText } from "@xmlez/adapter";
import type { XmlContinued, XmlDocument, XmlElement } from "@xmlez/adapter";

/** An element that began in a document before this one. */
export interface ContinuedElement {
  /** How many elements at its start were in the document before too. */
  readonly kept: number;
  /** How many elements in it came before and are not in this document, by their name without a prefix. */
  readonly before: ReadonlyMap<string, number>;
}

export interface Part {
  readonly continued: ReadonlyMap<XmlElement, ContinuedElement>;
  /** The elements that an earlier document had too, and that were reported there. */
  readonly repeated: ReadonlySet<XmlElement>;
  /** The paths of the bounds that were reported to come late, for all documents of a source. */
  readonly lateBounds: Set<string>;
}

/** The name in `{namespace}name` or `prefix:name`. */
const localName = (name: string): string => name.replace(/^(?:\{.*\}|[^:]*:)/, "");

function countsByLocalName(counts: ReadonlyMap<string, number>): ReadonlyMap<string, number> {
  const result = new Map<string, number>();
  for (const [name, count] of counts) {
    const local = localName(name);
    result.set(local, (result.get(local) ?? 0) + count);
  }
  return result;
}

/** Finds the elements that go on: each is the first one in the one around it that is not repeated. */
export function partOf(
  document: XmlDocument,
  continued: readonly XmlContinued[],
  lateBounds: Set<string>,
): Part {
  const elements = new Map<XmlElement, ContinuedElement>();
  const repeated = new Set<XmlElement>();
  let element: XmlElement | undefined = document[0];
  for (const { kept, before } of continued) {
    if (element === undefined) {
      break;
    }
    elements.set(element, { kept, before: countsByLocalName(before) });
    const children: readonly XmlElement[] = getChildren(element).flatMap((node) =>
      isXmlText(node) ? [] : [node],
    );
    for (const child of children.slice(0, kept)) {
      repeated.add(child);
    }
    element = children[kept];
  }
  return { continued: elements, repeated, lateBounds };
}
