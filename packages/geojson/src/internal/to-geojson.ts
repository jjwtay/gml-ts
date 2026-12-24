import {
  CoordinatesError,
  type GmlBoundedBy,
  type GmlContent,
  type GmlDocument,
  type GmlFeature,
  type GmlFeatureReference,
  type GmlGeometry,
} from "@gml-ts/parser";
import type { Feature, FeatureCollection, Geometry } from "geojson";

import type { GmlProperties, ToGeoJsonOptions, ToGeoJsonReport } from "../types.js";
import { referenceSystems } from "./reference-systems.js";
import { geometryConverter } from "./to/geometry.js";
import { geometryFinder } from "./to/index-geometries.js";
import { mainGeometry } from "./to/main-geometry.js";
import { type Bounds, geographicOrder, projection } from "./to/positions.js";
import { addedTo, type GeometryValue, propertiesOf } from "./to/properties.js";

type GeoJsonFeature = Feature<Geometry | null, GmlProperties>;

/** What `boundedBy` says, with the reference system of `outer` where it has none. */
function boundsOf(boundedBy: GmlBoundedBy | undefined, outer: Bounds): Bounds {
  if (boundedBy === undefined) {
    return outer;
  }
  const box = "Box" in boundedBy ? boundedBy.Box : undefined;
  const envelope = "Envelope" in boundedBy ? boundedBy.Envelope : undefined;
  if (envelope === undefined) {
    return { ...outer, srsName: box?.srsName ?? outer.srsName };
  }
  const { srsName = outer.srsName, srsDimension, lowerCorner } = envelope;
  const dimension = srsDimension ?? lowerCorner?.value.length;
  return { srsName, dimension: dimension ?? outer.dimension };
}

/**
 * Converts a GML document to GeoJSON.
 *
 * Each member of a collection is a feature, and so are those of collections in
 * it. A feature in a property of another is an object in its properties. A
 * document that is one geometry gives one feature without properties.
 *
 * GeoJSON has the longitude first, in WGS 84. Coordinates with the latitude
 * first are turned around, going by the `srsName`. For reference systems with
 * other coordinates give `reproject`.
 *
 * Arcs are written as lines, those given by their center only in WGS 84 and the
 * systems close to it, and solids as the polygons of their surface. Links
 * to other geometries of the document are followed. Attributes of properties,
 * such as `uom`, are left out; a function as `values` can keep them.
 *
 * @param document - The document, as `parseGml` of `@gml-ts/parser` returns it.
 * @param options - See {@link ToGeoJsonOptions}.
 * @returns The features, in the order of the document.
 * @throws `CoordinatesError` of `@gml-ts/parser` when a geometry cannot be
 * converted, unless `errors` is `"report"`, and a `TypeError` when that is
 * without `onReport`.
 *
 * @example
 * ```ts
 * import { toGeoJson } from "@gml-ts/geojson";
 * import { parseGml } from "@gml-ts/parser";
 * import proj4 from "proj4";
 *
 * const geojson = toGeoJson(parseGml(xml, adapter));
 *
 * proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +units=m +no_defs");
 * toGeoJson(parseGml(utm, adapter), {
 *   reproject: (position) => proj4("EPSG:25832", "WGS84", [...position]),
 * });
 * ```
 */
export function toGeoJson(
  document: GmlDocument,
  options: ToGeoJsonOptions = {},
): FeatureCollection<Geometry | null, GmlProperties> {
  const { errors, onReport, arcSegments = 64 } = options;
  if (errors === "report" && onReport === undefined) {
    throw new TypeError('errors: "report" needs the option onReport');
  }
  const systemOf = referenceSystems();
  const convert = geometryConverter({
    find: geometryFinder(document),
    project: projection(options, systemOf),
    systemOf,
    orderOf: geographicOrder(options, systemOf),
    arcSegments,
  });

  function geometryOf(
    geometry: GmlGeometry,
    bounds: Bounds,
    source: Omit<ToGeoJsonReport, "error">,
  ): Geometry | undefined {
    try {
      return convert(geometry, bounds);
    } catch (error) {
      if (errors !== "report" || !(error instanceof CoordinatesError)) {
        throw error;
      }
      onReport?.({ ...source, error });
      return undefined;
    }
  }

  function featureOf(feature: GmlFeature, outer: Bounds): GeoJsonFeature {
    const path = [feature];
    const main = mainGeometry(path, feature, options);
    const value: GeometryValue = (property, owners) => {
      const bounds = owners.reduce((around, { boundedBy }) => boundsOf(boundedBy, around), outer);
      const owner = owners.at(-1) ?? feature;
      return geometryOf(property.geometry, bounds, { feature: owner, property });
    };
    return {
      type: "Feature",
      ...(feature.id === undefined ? {} : { id: feature.id }),
      geometry: (main && value(main.property, main.path)) ?? null,
      properties: propertiesOf(path, feature, {
        options,
        main: main?.property,
        geometryValue: value,
      }),
    };
  }

  function featuresIn(content: GmlContent | GmlFeatureReference, outer: Bounds): GeoJsonFeature[] {
    switch (content.kind) {
      case "Geometry": {
        const geometry = geometryOf(content.geometry, outer, {}) ?? null;
        const properties = addedTo(content.element, [], {
          options,
          main: undefined,
          geometryValue: (property) => geometryOf(property.geometry, outer, { property }),
        });
        return [{ type: "Feature", geometry, properties: properties ?? {} }];
      }
      case "Feature":
        return [featureOf(content, outer)];
      case "FeatureCollection": {
        const bounds = boundsOf(content.boundedBy, outer);
        return content.members.flatMap((member) => featuresIn(member, bounds));
      }
      case "FeatureReference":
        return [];
    }
  }

  const outer: Bounds = { srsName: options.srsName, dimension: undefined };
  return { type: "FeatureCollection", features: featuresIn(document.content, outer) };
}
