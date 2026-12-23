import type {
  GmlContent,
  GmlDocumentContent,
  GmlFeature,
  GmlFeatureCollection,
  GmlFeatureReference,
  GmlVersion,
} from "../types.js";

/** A feature of a document, and where it is. */
export interface VisitedFeature<V extends GmlVersion = GmlVersion> {
  readonly feature: GmlFeature<V>;
  /** The collections and features it is in, from the outermost. */
  readonly parents: readonly (GmlFeature<V> | GmlFeatureCollection<V>)[];
}

function* visit<V extends GmlVersion>(
  content: GmlContent<V> | GmlFeatureReference,
  parents: VisitedFeature<V>["parents"],
): Generator<VisitedFeature<V>, void, undefined> {
  if (content.kind === "Geometry" || content.kind === "FeatureReference") {
    return;
  }
  if (content.kind === "Feature") {
    yield { feature: content, parents };
  }
  const inside = [...parents, content];
  for (const property of content.properties ?? []) {
    if (property.kind === "features") {
      for (const feature of property.features) {
        yield* visit<V>(feature, inside);
      }
    }
  }
  if (content.kind === "FeatureCollection") {
    for (const member of content.members) {
      yield* visit<V>(member, inside);
    }
  }
}

/**
 * Visits every feature of a document, at any depth, in document order. That is
 * the members of its collections, and the features in properties of others.
 * What a member with an `xlink:href` links to is not fetched.
 *
 * @param document - The parsed document.
 * @returns Each feature, with the collections and features it is in. They are
 * the objects of the document and not copies.
 *
 * @example
 * ```ts
 * for (const { feature, parents } of featuresOf(document)) {
 *   console.log([...parents, feature].map(({ name }) => name).join(" / "));
 * }
 * // "FeatureCollection / Road"
 * ```
 */
export function featuresOf<V extends GmlVersion>(
  document: GmlDocumentContent<V>,
): Generator<VisitedFeature<V>, void, undefined> {
  return visit<V>(document.content, []);
}
