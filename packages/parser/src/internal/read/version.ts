/** Telling the versions of GML apart. */
import type { XmlDocument } from "@xmlez/adapter";

import type { GmlVersion } from "../../types.js";
import {
  GML_NAMESPACE,
  GML32_NAMESPACE,
  isWfs,
  WFS20_NAMESPACE,
  XSI_NAMESPACE,
} from "../namespaces.js";
import { type Aliases, attributesOf, type Located, locateChildren, locateRoot } from "./element.js";
import type { Scope } from "./scope.js";

/** Elements of GML 3.1 that GML 2 does not have. */
const ONLY_31 = new Set(
  "pos posList exterior interior Envelope Curve Surface MultiCurve MultiSurface CompositeCurve CompositeSurface OrientableCurve OrientableSurface Solid curveMember curveMembers surfaceMember surfaceMembers pointMembers geometryMembers featureMembers segments patches LineStringSegment PolygonPatch curveProperty surfaceProperty TimeInstant TimePeriod".split(
    " ",
  ),
);
/** Elements of GML 2 that GML 3.1 deprecates. */
const DEPRECATED = new Set(
  "coordinates coord outerBoundaryIs innerBoundaryIs MultiLineString MultiPolygon".split(" "),
);

function* everyElement(parent: Located, aliases: Aliases): Generator<Located> {
  yield parent;
  for (const child of locateChildren(parent, aliases)) {
    yield* everyElement(child, aliases);
  }
}

/** The GML version that the schema locations of the root element name, for the namespace of 2 and 3.1. */
function locationVersion(root: Located, aliases: Aliases): GmlVersion | undefined {
  const location = attributesOf(root, aliases)[`{${XSI_NAMESPACE}}schemaLocation`] ?? "";
  const major = /\/gml\/([23])\./.exec(location)?.[1];
  return major === undefined ? undefined : major === "2" ? "2" : "3.1";
}

/**
 * The version of a parsed document. GML 3.2 has a namespace of its own. GML 2
 * and 3.1 share one: the first element that only one of them has decides, then
 * the schema location, and then elements that GML 3.1 deprecates.
 */
export function versionOf(document: XmlDocument, base: Scope, aliases: Aliases): GmlVersion {
  const root = locateRoot(document[0], base, aliases);
  let shared = false;
  let deprecated = false;
  let wfs = false;
  for (const element of everyElement(root, aliases)) {
    const { name, namespace } = element;
    if (namespace === GML32_NAMESPACE || namespace === WFS20_NAMESPACE) {
      return "3.2";
    }
    wfs ||= isWfs(namespace);
    if (namespace === GML_NAMESPACE) {
      shared = true;
      if (name === "Box") {
        return "2";
      }
      if (ONLY_31.has(name)) {
        return "3.1";
      }
      deprecated ||= DEPRECATED.has(name);
    }
    const attributes = attributesOf(element, aliases);
    if (Object.hasOwn(attributes, `{${GML32_NAMESPACE}}id`)) {
      return "3.2";
    }
    if (Object.hasOwn(attributes, `{${GML_NAMESPACE}}id`)) {
      return "3.1";
    }
  }
  if (!shared && !wfs) {
    return "3.2";
  }
  return locationVersion(root, aliases) ?? (deprecated ? "2" : "3.1");
}
