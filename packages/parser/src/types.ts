/** Shared public types of @gml-ts/parser. */
import type * as Gml2 from "@gml-ts/gml2";
import type * as Gml31 from "@gml-ts/gml31";
import type * as Gml32 from "@gml-ts/gml32";
import type { XmlDataError, XmlNode } from "@xmlez/adapter";

/**
 * The GML versions the parser reads. `"2"` is GML 2.1.2, typed by
 * `@gml-ts/gml2`; `"3.1"` is GML 3.1.1, typed by `@gml-ts/gml31`; and
 * `"3.2"` is GML 3.2.1, typed by `@gml-ts/gml32`.
 */
export type GmlVersion = "2" | "3.1" | "3.2";

interface Geometries {
  readonly "2": NonNullable<Gml2.GeometryPropertyType["_Geometry"]>;
  readonly "3.1": NonNullable<Gml31.GeometryPropertyType["_Geometry"]>;
  readonly "3.2": NonNullable<Gml32.GeometryPropertyType["AbstractGeometry"]>;
}

interface Bounds {
  readonly "2": Gml2.BoundedBy;
  readonly "3.1": Gml31.BoundedBy;
  readonly "3.2": Gml32.BoundedBy;
}

/** A geometry element of a version, such as a `Point`, or of any. Compare `kind` to tell them apart. */
export type GmlGeometry<V extends GmlVersion = GmlVersion> = Geometries[V];

/** A `<gml:boundedBy>` of a version, or of any. */
export type GmlBoundedBy<V extends GmlVersion = GmlVersion> = Bounds[V];

/** What every element of an application schema has. */
interface GmlElement {
  /** The name of the element, without a prefix: `"Road"`. */
  readonly name: string;
  /** The namespace of the element, or `""` when it has none. */
  readonly namespace: string;
  /**
   * The attributes that have no property of their own here. The name of one in a
   * namespace is `{namespace}name`.
   */
  readonly attributes?: Readonly<Record<string, string>>;
}

/** A property with text, such as `<app:lanes>2</app:lanes>`. It can be empty. */
export interface GmlTextProperty extends GmlElement {
  readonly kind: "text";
  /** The text as written: GML has the type of the value in the schema of the feature only. */
  readonly text: string;
}

/**
 * The element of another schema that a geometry was read from, going by the
 * option `geometryElements`, with what that schema adds to the geometry.
 */
export interface GmlGeometryElement<V extends GmlVersion = GmlVersion> extends GmlElement {
  /** The elements in it that are not of GML, such as the `elevation` of an `aixm:ElevatedPoint`. */
  readonly properties?: readonly GmlProperty<V>[];
}

/** A property with a geometry in it. */
export interface GmlGeometryProperty<V extends GmlVersion = GmlVersion> extends GmlElement {
  readonly kind: "geometry";
  readonly geometry: GmlGeometry<V>;
  /** The element that the geometry has in place of that of GML. */
  readonly element?: GmlGeometryElement<V>;
}

/** A property with other features in it. */
export interface GmlFeaturesProperty<V extends GmlVersion = GmlVersion> extends GmlElement {
  readonly kind: "features";
  readonly features: readonly GmlFeature<V>[];
}

/** A property with any other content, which is kept as XML. */
export interface GmlXmlProperty extends GmlElement {
  readonly kind: "xml";
  /** The elements and text in it, with the namespace declarations that they need. */
  readonly content: readonly XmlNode[];
}

/** A property of a feature. Compare `kind` to tell what it has in it. */
export type GmlProperty<V extends GmlVersion = GmlVersion> =
  | GmlTextProperty
  | GmlGeometryProperty<V>
  | GmlFeaturesProperty<V>
  | GmlXmlProperty;

/** A feature: an element of an application schema, such as `<app:Road>`. */
export interface GmlFeature<V extends GmlVersion = GmlVersion> extends GmlElement {
  readonly kind: "Feature";
  /** The `gml:id`, or the `fid` that GML 2 has in its place. */
  readonly id?: string;
  readonly boundedBy?: GmlBoundedBy<V>;
  /** The properties in the order of the document. One that repeats is there several times. */
  readonly properties: readonly GmlProperty<V>[];
}

/** A member of a collection that is in another place, given by its `xlink:href`. */
export interface GmlFeatureReference {
  readonly kind: "FeatureReference";
  readonly href: string;
}

/** An element with features as its members, such as a `<wfs:FeatureCollection>`. */
export interface GmlFeatureCollection<V extends GmlVersion = GmlVersion> extends GmlElement {
  readonly kind: "FeatureCollection";
  readonly id?: string;
  readonly boundedBy?: GmlBoundedBy<V>;
  /** What the collection has beside its members. */
  readonly properties?: readonly GmlProperty<V>[];
  /**
   * The element that each member is in.
   *
   * @defaultValue `wfs:member` in a collection of WFS 2.0, and otherwise `gml:featureMember`.
   */
  readonly memberElement?: { readonly name: string; readonly namespace: string };
  readonly members: readonly (GmlFeature<V> | GmlFeatureCollection<V> | GmlFeatureReference)[];
}

/** A document that is one geometry. */
export interface GmlGeometryContent<V extends GmlVersion = GmlVersion> {
  readonly kind: "Geometry";
  readonly geometry: GmlGeometry<V>;
  /** The element that the geometry has in place of that of GML. */
  readonly element?: GmlGeometryElement<V>;
}

/** What the root element of a document is. Compare `kind` to tell. */
export type GmlContent<V extends GmlVersion = GmlVersion> =
  | GmlFeatureCollection<V>
  | GmlFeature<V>
  | GmlGeometryContent<V>;

/** A document without its version. */
export interface GmlDocumentContent<V extends GmlVersion> {
  readonly content: GmlContent<V>;
  /**
   * The prefixes to write for the namespaces of features and properties, by
   * prefix. A namespace that has none here is given one.
   */
  readonly namespaces?: Readonly<Record<string, string>>;
}

/** A GML 2.1.2 document. */
export interface Gml2Document extends GmlDocumentContent<"2"> {
  readonly version: "2";
}

/** A GML 3.1.1 document. */
export interface Gml31Document extends GmlDocumentContent<"3.1"> {
  readonly version: "3.1";
}

/** A GML 3.2.1 document. */
export interface Gml32Document extends GmlDocumentContent<"3.2"> {
  readonly version: "3.2";
}

/**
 * A parsed GML document with the version it was read as. Compare `version` to
 * narrow its geometries to the types of that version.
 */
export type GmlDocument = Gml2Document | Gml31Document | Gml32Document;

/**
 * How a document that is not valid GML is read. {@link parseGml} reads with
 * {@link defaultReadOptions} unless it is given others.
 */
export interface GmlReadOptions {
  /**
   * Namespaces read as another one: a name in a namespace that is a key is read
   * as the same name in the namespace that is its value. Content that is kept
   * as XML keeps its own.
   *
   * @defaultValue `{}`
   */
  readonly namespaceAliases?: Readonly<Record<string, string>>;
  /**
   * What the prefixes `gml`, `xlink` and `xsi` mean where a document does not
   * declare them, as in the `<gml:Point>` that databases give. `"wellKnown"`
   * reads them as what they always are. With `"unknown"` such a name has no
   * namespace. An XML parser that checks namespaces, such as that of a browser,
   * rejects these documents before this package sees them.
   *
   * @defaultValue `"unknown"`
   */
  readonly undeclaredPrefixes?: "wellKnown" | "unknown";
  /**
   * `"ignoreCase"` also reads other capitalisations of `true` and `false` in
   * geometries, such as `TRUE`.
   *
   * @defaultValue `"exact"`
   */
  readonly booleans?: "exact" | "ignoreCase";
  /**
   * What an element or attribute of a geometry that takes a number, a boolean or
   * one of a list of words is read as when it has no value: an error, or as if
   * it were not there.
   *
   * @defaultValue `"error"`
   */
  readonly emptyScalars?: "error" | "absent";
  /**
   * What a whole number that a `number` cannot hold is read as in a geometry: an
   * error, or the nearest one that it can.
   *
   * @defaultValue `"error"`
   */
  readonly inexactIntegers?: "error" | "round";
  /**
   * The elements to keep where a geometry can have one of several and has more,
   * each written `{namespace}name`.
   *
   * @defaultValue `[]`: more than one element throws.
   */
  readonly preferElements?: readonly string[];
}

/** Something that a document has and the parsed document does not, or that is wrong with it. */
export interface GmlReadReport {
  /**
   * Why there is a report. Without `errors: "report"`:
   *
   * - `"unknownElement"`, `"unknownAttribute"`, `"unknownText"`: GML does not
   *   have it, or not in this place.
   * - `"emptyValue"`: it has no value, and `emptyScalars` is `"absent"`.
   * - `"notPreferred"`: `preferElements` has another element of the same place.
   * - `"replacedElement"`: an element of `geometryElements` is in a geometry, and
   *   was read as that of GML. Its name is not in the result.
   *
   * From `parseGmlStream` also:
   *
   * - `"lateBounds"`: the `boundedBy` of a collection comes after members that were
   *   given out before it. Only the document that it is in has it, so the
   *   geometries of the others lack the `srsName` that it may have.
   *
   * With `errors: "report"` also:
   *
   * - `"invalid"`: it cannot be read, or misses something that it needs.
   * - `"tooMany"`: GML allows one, and one before it was read.
   * - `"defaultUsed"`: it cannot be read, and has the default of the schema.
   *
   * Later versions can add reasons, so handle one that you do not know as well.
   */
  readonly reason:
    | "unknownElement"
    | "unknownAttribute"
    | "unknownText"
    | "emptyValue"
    | "notPreferred"
    | "replacedElement"
    | "invalid"
    | "tooMany"
    | "defaultUsed"
    | "lateBounds"
    | (string & {});
  /**
   * Where it is, such as `/FeatureCollection/featureMember[0]/Road/line/LineString/posList`.
   * An index counts the elements with the same name, from 0.
   */
  readonly path: string;
  /** The name of the element or attribute, as `{namespace}name`. Text has none. */
  readonly name?: string;
  /** What happened, for people. */
  readonly message: string;
  /** The error that was not thrown, with `errors: "report"`. */
  readonly error?: XmlDataError;
}

/** Options of the `parseGml` of the entry point of one version. */
export interface ParseGmlVersionOptions {
  /**
   * How a document that is not valid GML is read. Options given here are used in
   * place of the defaults and not merged with them.
   *
   * @defaultValue {@link defaultReadOptions}
   */
  readonly read?: GmlReadOptions;
  /**
   * Elements of other schemas that are geometries: the name of each, as
   * `{namespace}name`, with that of the geometry of GML that it extends or
   * renames. What its schema adds is in the `element` of the
   * {@link GmlGeometryProperty}, and {@link buildGml} writes it again.
   *
   * One inside of another geometry is read as that of GML, and `onReport` is
   * told. A `TypeError` is thrown for one that stands for a geometry that the
   * version does not have.
   *
   * @defaultValue `{}`: such an element is a feature, or kept as XML.
   *
   * @example
   * ```ts
   * parseGml(xml, adapter, {
   *   geometryElements: { "{http://www.aixm.aero/schema/5.1.1}ElevatedPoint": "Point" },
   * });
   * ```
   */
  readonly geometryElements?: Readonly<Record<string, string>>;
  /**
   * What happens with a geometry that is not valid and that `read` does not
   * forgive. `"throw"` throws an `XmlDataError`. `"report"` leaves out what
   * cannot be read, calls `onReport` and reads on. A geometry that cannot do
   * without it is kept as XML, in a {@link GmlXmlProperty}. A document that is
   * not XML, or is such a geometry itself, throws with either.
   *
   * @defaultValue `"throw"`
   */
  readonly errors?: "throw" | "report";
  /**
   * What happens with a document that is the error report of a service, such as
   * an `<ows:ExceptionReport>`, and not GML. `"throw"` throws a
   * {@link ServiceExceptionError}, whatever `errors` is. `"feature"` reads the
   * report as a feature.
   *
   * @defaultValue `"throw"`
   */
  readonly serviceExceptions?: "throw" | "feature";
  /**
   * Is called for all that the document has and the result does not.
   * `errors: "report"` needs it.
   */
  readonly onReport?: (report: GmlReadReport) => void;
}

/** Options of {@link parseGml}. */
export interface ParseGmlOptions extends ParseGmlVersionOptions {
  /**
   * The version to read the document as.
   *
   * @defaultValue The one that {@link detectGmlVersion} gives.
   */
  readonly version?: GmlVersion;
}

/** How large the documents of {@link parseGmlStream} are. */
export interface GmlBatchOptions {
  /**
   * How many characters of new content a document has before the next one begins.
   * One member is never cut, so a document can be longer.
   *
   * @defaultValue 65536
   */
  readonly batchSize?: number;
  /**
   * The most characters that one document can have, with what is repeated in it. A
   * longer one is an `XmlParseError`. Set it for sources that you do not trust:
   * one member can be as long as the source.
   *
   * @defaultValue No limit
   */
  readonly maxDocumentSize?: number;
}

/** Options of the `parseGmlStream` of the entry point of one version. */
export interface ParseGmlVersionStreamOptions extends ParseGmlVersionOptions, GmlBatchOptions {}

/** Options of {@link parseGmlStream}. */
export interface ParseGmlStreamOptions extends ParseGmlOptions, GmlBatchOptions {
  /**
   * The version to read the source as.
   *
   * @defaultValue The one that {@link detectGmlVersion} gives for the first
   * document. When a later one shows that it is another, that is an error.
   */
  readonly version?: GmlVersion;
}

/** Options of {@link buildGml}: how the XML is written. */
export interface BuildGmlOptions {
  /**
   * The prefix of the GML elements. With `""` they have none. That does not
   * work for a document with features or properties that have no namespace.
   *
   * @defaultValue `"gml"`
   */
  readonly prefix?: string;
}
