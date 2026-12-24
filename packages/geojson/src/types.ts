/** Public types of @gml-ts/geojson. */
import type {
  CoordinatesError,
  GmlFeature,
  GmlGeometryProperty,
  GmlTextProperty,
  GmlVersion,
  Position,
} from "@gml-ts/parser";
import type { Feature, FeatureCollection, Geometry } from "geojson";

/** The properties of a GeoJSON feature, by the names of the GML properties without a prefix. */
export interface GmlProperties {
  /** The name of the feature element, such as `"Road"`, unless the option `typeName` changes it. */
  readonly "@type"?: string;
  readonly [name: string]: unknown;
}

/**
 * Gives the value of a property with text.
 *
 * @param property - The property, with its attributes such as `uom`.
 * @param feature - The feature it is directly in.
 * @returns The value for the GeoJSON.
 */
export type ValueFunction = (property: GmlTextProperty, feature: GmlFeature) => unknown;

/** What {@link toGeoJson} left out, with the option `errors: "report"`. */
export interface ToGeoJsonReport {
  /** The feature with the geometry. There is none for a document that is one geometry. */
  readonly feature?: GmlFeature;
  /** The property with the geometry that was left out. */
  readonly property?: GmlGeometryProperty;
  /** Why it was. */
  readonly error: CoordinatesError;
}

/** Options of {@link toGeoJson}. */
export interface ToGeoJsonOptions {
  /**
   * The name of the property that has the geometry of the GeoJSON feature. Other
   * geometries of a feature are in its properties, as GeoJSON.
   *
   * @defaultValue The first property with a geometry.
   */
  readonly geometry?: string;
  /**
   * Where the geometry of the GeoJSON feature is looked for. `"nested"` takes that
   * of a feature in a property when the feature has none itself, as in AIXM,
   * where it is in a time slice. The first in the order of the document is used,
   * whatever time it is for. With `geometry` it is the first with that name.
   *
   * @defaultValue `"own"`: only the properties of the feature itself.
   */
  readonly geometrySearch?: "own" | "nested";
  /**
   * The property with the name of the feature element. With `false` there is none.
   *
   * @defaultValue `"@type"`
   */
  readonly typeName?: string | false;
  /**
   * The values of properties with text. GML has their types in the schema of the
   * features only, so by default they stay text. `"detect"` makes a number of
   * what is written as one, unless it would change, as `007` would, and a
   * boolean of `true` and `false`. It looks at each value by itself, so that a
   * property can have numbers in some features and text in others.
   *
   * @defaultValue `"text"`
   */
  readonly values?: "text" | "detect" | ValueFunction;
  /**
   * The reference system of geometries that have no `srsName`, and none in the
   * `boundedBy` of their feature or collections.
   */
  readonly srsName?: string;
  /**
   * The order of the coordinates: `"xy"` has the longitude or easting first.
   * `"auto"` goes by the `srsName`; see `parseSrsName` of `@gml-ts/parser`. A
   * geometry in a system whose order that does not know is an error. One without
   * a `srsName` is taken as `"xy"`.
   *
   * @defaultValue `"auto"`
   */
  readonly axisOrder?: "auto" | "xy" | "yx";
  /**
   * Converts a position to the longitude and latitude that GeoJSON has, with a
   * library such as `proj4`. It is called for every position and gets the
   * longitude or easting first, and the `srsName`. `false` keeps the
   * coordinates of any reference system.
   *
   * @defaultValue None: WGS 84 and the systems within about two metres of it,
   * such as ETRS89, are kept, and any other is an error.
   */
  readonly reproject?: ((position: Position, srsName: string | undefined) => Position) | false;
  /**
   * How many lines a whole circle is made of. GeoJSON has no arcs. A circle in
   * lines is a little smaller: with 64 by 0.12% of its radius in their middle.
   *
   * @defaultValue `64`
   */
  readonly arcSegments?: number;
  /**
   * What happens with a geometry that cannot be converted. `"throw"` throws a
   * `CoordinatesError` of `@gml-ts/parser`. `"report"` leaves the geometry out,
   * calls `onReport` and goes on.
   *
   * @defaultValue `"throw"`
   */
  readonly errors?: "throw" | "report";
  /** Is called for each geometry that is left out with `errors: "report"`, which needs it. */
  readonly onReport?: (report: ToGeoJsonReport) => void;
}

/** The GeoJSON that {@link fromGeoJson} takes. */
export type GeoJsonInput = FeatureCollection<Geometry | null> | Feature<Geometry | null> | Geometry;

/** Options of {@link fromGeoJson}. */
export interface FromGeoJsonOptions<Version extends GmlVersion = "3.2"> {
  /**
   * The version of GML to give.
   *
   * @defaultValue `"3.2"`
   */
  readonly version?: Version;
  /**
   * The name of the feature elements that have none in the property `typeName`.
   *
   * @defaultValue `"Feature"`
   */
  readonly name?: string;
  /**
   * The namespace of the features and their properties.
   *
   * @defaultValue `""`: they have none.
   */
  readonly namespace?: string;
  /** The prefix to write for `namespace`. */
  readonly prefix?: string;
  /**
   * The property that has the name of the feature element, as {@link toGeoJson}
   * gives it. With `false` all properties are data.
   *
   * @defaultValue `"@type"`
   */
  readonly typeName?: string | false;
  /**
   * The name of the property that the geometry is written in.
   *
   * @defaultValue `"geometry"`
   */
  readonly geometry?: string;
  /**
   * The reference system to write. The coordinates are written in its order.
   *
   * @defaultValue `"EPSG:4326"` for GML 2, and otherwise
   * `"urn:ogc:def:crs:EPSG::4326"`, or `4979` for positions with a height.
   */
  readonly srsName?: string;
  /**
   * The order to write the coordinates in: `"xy"` has the longitude or easting
   * first. `"auto"` goes by the `srsName`, and throws for a system whose order
   * `parseSrsName` of `@gml-ts/parser` does not know.
   *
   * @defaultValue `"auto"`
   */
  readonly axisOrder?: "auto" | "xy" | "yx";
  /**
   * Converts the longitude and latitude to `srsName`, and gives the easting
   * first. A reference system other than WGS 84 and those close to it needs it.
   */
  readonly reproject?: (position: Position, srsName: string) => Position;
}
