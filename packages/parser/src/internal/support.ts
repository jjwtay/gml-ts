/**
 * What reading and writing needs of a GML version. The generated parsers and builders are
 * apart, so that an application that only reads does not get the builders in its bundle.
 */
import type { XmlAdapter, XmlReadOptions, XmlWriteOptions } from "@xmlez/adapter";

import type { GmlBoundedBy, GmlGeometry, GmlVersion } from "../types.js";

/** The generated parser for one element. */
export interface Reader<T> {
  parse(xml: string, adapter: XmlAdapter, options?: XmlReadOptions): T;
}

/** The generated builder for one element. */
export interface Writer<T> {
  build(value: T, adapter: XmlAdapter, options?: XmlWriteOptions): string;
}

/** The parser for every geometry of a version, by its element name. */
export type GeometryReaders<V extends GmlVersion> = {
  readonly [Kind in GmlGeometry<V>["kind"]]: Reader<Extract<GmlGeometry<V>, { kind: Kind }>>;
};

/** The builder for every geometry of a version, by its element name. */
export type GeometryWriters<V extends GmlVersion> = {
  readonly [Kind in GmlGeometry<V>["kind"]]: Writer<Extract<GmlGeometry<V>, { kind: Kind }>>;
};

interface VersionSupport<V extends GmlVersion> {
  readonly version: V;
  readonly namespace: string;
}

/** What reads a version. */
export interface VersionReaders<V extends GmlVersion> extends VersionSupport<V> {
  readonly geometries: Readonly<Record<string, Reader<GmlGeometry<V>>>>;
  readonly boundedBy: Reader<GmlBoundedBy<V>>;
}

/** What writes a version. */
export interface VersionWriters<V extends GmlVersion> extends VersionSupport<V> {
  readonly geometries: Readonly<Record<string, Writer<GmlGeometry<V>>>>;
  readonly boundedBy: Writer<GmlBoundedBy<V>>;
}

/** The functions for the geometry called `name`, if the version has one. */
export function forGeometry<T>(
  { geometries }: { readonly geometries: Readonly<Record<string, T>> },
  name: string,
): T | undefined {
  return Object.hasOwn(geometries, name) ? geometries[name] : undefined;
}
