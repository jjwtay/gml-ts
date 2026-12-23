/** What reading and writing needs of a GML version. */
import type { XmlAdapter, XmlReadOptions, XmlWriteOptions } from "@xmlez/adapter";

import type { GmlBoundedBy, GmlGeometry, GmlVersion } from "../types.js";

/** The generated functions for one element. */
export interface Codec<T> {
  parse(xml: string, adapter: XmlAdapter, options?: XmlReadOptions): T;
  build(value: T, adapter: XmlAdapter, options?: XmlWriteOptions): string;
}

/** The generated functions for every geometry of a version, by its element name. */
export type GeometryCodecs<V extends GmlVersion> = {
  readonly [Kind in GmlGeometry<V>["kind"]]: Codec<Extract<GmlGeometry<V>, { kind: Kind }>>;
};

export interface VersionSupport<V extends GmlVersion> {
  readonly version: V;
  readonly namespace: string;
  readonly geometries: Readonly<Record<string, Codec<GmlGeometry<V>>>>;
  readonly boundedBy: Codec<GmlBoundedBy<V>>;
}

/** The functions for the geometry called `name`, if the version has one. */
export function geometryCodec<V extends GmlVersion>(
  support: VersionSupport<V>,
  name: string,
): Codec<GmlGeometry<V>> | undefined {
  return Object.hasOwn(support.geometries, name) ? support.geometries[name] : undefined;
}
