import {
  type Gml2Document,
  type Gml31Document,
  type Gml32Document,
  type GmlBoundedBy,
  type GmlDocument,
  type GmlDocumentContent,
  type GmlFeature,
  type GmlVersion,
  parseSrsName,
} from "@gml-ts/parser";
import type { Feature, Geometry, Position } from "geojson";

import type { FromGeoJsonOptions, GeoJsonInput } from "../types.js";
import {
  type GeometryContext,
  type GeometryWriter,
  writeGml2,
  writeGml31,
  writeGml32,
} from "./from/geometry.js";
import { idGiver, xmlName } from "./from/names.js";
import { type PropertyContext, writeProperty } from "./from/properties.js";
import { referenceSystemOf, unknownOrder } from "./reference-systems.js";

const GML = "http://www.opengis.net/gml";

/** What differs between the versions. */
interface Target<V extends GmlVersion> {
  readonly version: V;
  readonly gml: string;
  /** The namespace of `<FeatureCollection>`. GML 2 has only an abstract one. */
  readonly collection: string;
  readonly write: GeometryWriter<V>;
  /** The bounds of a collection, where they are required. */
  readonly boundedBy?: GmlBoundedBy<V>;
}

const GML2: Target<"2"> = {
  version: "2",
  gml: GML,
  collection: "http://www.opengis.net/wfs",
  write: writeGml2,
  boundedBy: { kind: "boundedBy", null: "unknown" },
};
const GML31: Target<"3.1"> = { version: "3.1", gml: GML, collection: GML, write: writeGml31 };
const GML32: Target<"3.2"> = {
  version: "3.2",
  gml: `${GML}/3.2`,
  collection: `${GML}/3.2`,
  write: writeGml32,
};

function hasHeight(geometry: Geometry): boolean {
  if (geometry.type === "GeometryCollection") {
    return geometry.geometries.some(hasHeight);
  }
  let first: unknown = geometry.coordinates;
  while (Array.isArray(first) && Array.isArray(first[0])) {
    first = first[0];
  }
  return Array.isArray(first) && first.length > 2;
}

function convert<V extends GmlVersion>(
  geojson: GeoJsonInput,
  target: Target<V>,
  options: FromGeoJsonOptions<V>,
): GmlDocumentContent<V> {
  const { version, gml, write } = target;
  const { namespace = "", prefix, typeName = "@type", reproject, axisOrder = "auto" } = options;
  if (
    options.srsName !== undefined &&
    reproject === undefined &&
    !referenceSystemOf(options.srsName).isLikeWgs84
  ) {
    throw new TypeError(
      `"${options.srsName}" does not have the coordinates of GeoJSON: give the option reproject`,
    );
  }
  const uniqueId = idGiver();

  function srsNameOf(geometry: Geometry): string {
    const code = hasHeight(geometry) ? 4979 : 4326;
    return options.srsName ?? (version === "2" ? "EPSG:4326" : `urn:ogc:def:crs:EPSG::${code}`);
  }

  function writeGeometry(geometry: Geometry, owner: string) {
    const srsName = srsNameOf(geometry);
    const order = axisOrder === "auto" ? parseSrsName(srsName)?.axisOrder : axisOrder;
    if (order === undefined) {
      throw new TypeError(unknownOrder(srsName));
    }
    const context: GeometryContext = {
      nextId: () => uniqueId(`${owner}.geometry`),
      project(position: Position) {
        const [x = Number.NaN, y = Number.NaN, ...rest] =
          reproject?.(position, srsName) ?? position;
        return order === "yx" ? [y, x, ...rest] : [x, y, ...rest];
      },
    };
    return write(geometry, srsName, context);
  }

  function writeFeature(feature: Feature<Geometry | null>, index: number): GmlFeature<V> {
    const { properties } = feature;
    const isIdRequired = version === "3.2";
    const id =
      feature.id !== undefined || isIdRequired
        ? uniqueId(String(feature.id ?? `feature.${index + 1}`))
        : undefined;
    const owner = id ?? `feature.${index + 1}`;
    const context: PropertyContext<V> = {
      namespace,
      gml,
      writeGeometry: (geometry) => ({
        kind: "geometry",
        name: "",
        namespace,
        geometry: writeGeometry(geometry, owner),
      }),
    };
    const type = typeName === false ? undefined : properties?.[typeName];
    const isType = typeof type === "string" && type !== "";
    const written = Object.entries(properties ?? {}).flatMap(([key, value]) =>
      isType && key === typeName ? [] : writeProperty(key, value, context),
    );
    // Those of GML itself come first in the schema of every feature.
    const first = written.filter((property) => property.namespace === gml);
    const others = written.filter((property) => property.namespace !== gml);
    return {
      kind: "Feature",
      name: xmlName(isType ? type : (options.name ?? "Feature")),
      namespace,
      ...(id === undefined ? {} : { id }),
      properties: [
        ...first,
        ...(feature.geometry === null
          ? []
          : [
              {
                kind: "geometry",
                name: xmlName(options.geometry ?? "geometry"),
                namespace,
                geometry: writeGeometry(feature.geometry, owner),
              } as const,
            ]),
        ...others,
      ],
    };
  }

  const names =
    prefix === undefined || namespace === "" ? {} : { namespaces: { [prefix]: namespace } };
  switch (geojson.type) {
    case "FeatureCollection":
      return {
        ...names,
        content: {
          kind: "FeatureCollection",
          name: "FeatureCollection",
          namespace: target.collection,
          ...(version === "3.2" ? { id: uniqueId("collection") } : {}),
          ...(target.boundedBy === undefined ? {} : { boundedBy: target.boundedBy }),
          members: geojson.features.map(writeFeature),
        },
      };
    case "Feature":
      return { ...names, content: writeFeature(geojson, 0) };
    default:
      return { content: { kind: "Geometry", geometry: writeGeometry(geojson, "document") } };
  }
}

/**
 * Converts GeoJSON to a GML document, for `buildGml` of `@gml-ts/parser`.
 *
 * It is the reverse of {@link toGeoJson}. A list in the properties is written as
 * a property for each item, an object as elements in the property, and `null` as
 * `xsi:nil`. Characters that names in XML cannot have become `_`.
 *
 * GML 3.2 needs an id for every feature and geometry. The id of a feature is
 * kept where it is valid in XML and there only once, and is changed otherwise.
 *
 * The features are not described by a schema: GML has that for them in a file of
 * its own, which this function does not write.
 *
 * @param geojson - A feature collection, a feature or a geometry.
 * @param options - The version, and the names of the features; see {@link FromGeoJsonOptions}.
 * @returns The document.
 * @throws A `TypeError` when `srsName` needs `reproject` or `axisOrder`, and `CoordinatesError`
 * of `@gml-ts/parser` when coordinates are not finite numbers.
 *
 * @example
 * ```ts
 * import { fromGeoJson } from "@gml-ts/geojson";
 * import { buildGml } from "@gml-ts/parser";
 *
 * const document = fromGeoJson(geojson, {
 *   name: "Road",
 *   namespace: "http://example.com/app",
 *   prefix: "app",
 * });
 * const xml = buildGml(document, adapter);
 * ```
 */
export function fromGeoJson(
  geojson: GeoJsonInput,
  options?: FromGeoJsonOptions<"3.2">,
): Gml32Document;
export function fromGeoJson(
  geojson: GeoJsonInput,
  options: FromGeoJsonOptions<"3.1"> & { readonly version: "3.1" },
): Gml31Document;
export function fromGeoJson(
  geojson: GeoJsonInput,
  options: FromGeoJsonOptions<"2"> & { readonly version: "2" },
): Gml2Document;
export function fromGeoJson(
  geojson: GeoJsonInput,
  options: FromGeoJsonOptions<GmlVersion>,
): GmlDocument;
export function fromGeoJson(
  geojson: GeoJsonInput,
  { version = "3.2", ...options }: FromGeoJsonOptions<GmlVersion> = {},
): GmlDocument {
  switch (version) {
    case "2":
      return { version, ...convert(geojson, GML2, options) };
    case "3.1":
      return { version, ...convert(geojson, GML31, options) };
    case "3.2":
      return { version, ...convert(geojson, GML32, options) };
  }
}
