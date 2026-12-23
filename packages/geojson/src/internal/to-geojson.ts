import {
  CoordinatesError,
  type GmlBoundedBy,
  type GmlContent,
  type GmlDocument,
  type GmlFeature,
  type GmlFeatureReference,
  type GmlGeometry,
  type GmlGeometryProperty,
} from "@gml-ts/parser";
import type { Feature, FeatureCollection, Geometry } from "geojson";

import type { GmlProperties, ToGeoJsonOptions, ToGeoJsonReport } from "../types.js";
import { geometryConverter } from "./to/geometry.js";
import { geometryFinder } from "./to/index-geometries.js";
import { projection } from "./to/positions.js";
import { propertiesOf } from "./to/properties.js";

type GeoJsonFeature = Feature<Geometry | null, GmlProperties>;

function boundsSrsName(boundedBy: GmlBoundedBy | undefined): string | undefined {
  if (boundedBy === undefined) {
    return undefined;
  }
  return "Box" in boundedBy
    ? boundedBy.Box?.srsName
    : "Envelope" in boundedBy
      ? boundedBy.Envelope?.srsName
      : undefined;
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
 * Arcs are written as lines, and solids as the polygons of their surface. Links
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
  const convert = geometryConverter({
    find: geometryFinder(document),
    project: projection(options),
    arcSegments,
  });

  function geometryOf(
    geometry: GmlGeometry,
    srsName: string | undefined,
    source: Omit<ToGeoJsonReport, "error">,
  ): Geometry | undefined {
    try {
      return convert(geometry, srsName);
    } catch (error) {
      if (errors !== "report" || !(error instanceof CoordinatesError)) {
        throw error;
      }
      onReport?.({ ...source, error });
      return undefined;
    }
  }

  function featureOf(feature: GmlFeature, outer: string | undefined): GeoJsonFeature {
    const srsName = boundsSrsName(feature.boundedBy) ?? outer;
    const main = feature.properties.find(
      (property): property is GmlGeometryProperty =>
        property.kind === "geometry" &&
        (options.geometry === undefined || property.name === options.geometry),
    );
    const value = (property: GmlGeometryProperty, owner: GmlFeature) =>
      geometryOf(property.geometry, boundsSrsName(owner.boundedBy) ?? srsName, {
        feature: owner,
        property,
      });
    return {
      type: "Feature",
      ...(feature.id === undefined ? {} : { id: feature.id }),
      geometry: (main && value(main, feature)) ?? null,
      properties: propertiesOf(feature, main, options, value),
    };
  }

  function featuresIn(
    content: GmlContent | GmlFeatureReference,
    outer: string | undefined,
  ): GeoJsonFeature[] {
    switch (content.kind) {
      case "Geometry": {
        const geometry = geometryOf(content.geometry, outer, {}) ?? null;
        return [{ type: "Feature", geometry, properties: {} }];
      }
      case "Feature":
        return [featureOf(content, outer)];
      case "FeatureCollection": {
        const srsName = boundsSrsName(content.boundedBy) ?? outer;
        return content.members.flatMap((member) => featuresIn(member, srsName));
      }
      case "FeatureReference":
        return [];
    }
  }

  return { type: "FeatureCollection", features: featuresIn(document.content, options.srsName) };
}
