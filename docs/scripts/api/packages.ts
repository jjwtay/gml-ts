/** Which packages the site documents, and where their source is linked. */
import type { ApiPackageEntry } from "./model.ts";

/** The packages the site documents, in sidebar order: every package that is published. */
export const API_PACKAGES: readonly ApiPackageEntry[] = [
  { name: "@gml-ts/parser", slug: "parser", dir: "packages/parser" },
  { name: "@gml-ts/geojson", slug: "geojson", dir: "packages/geojson" },
  { name: "@gml-ts/gml32", slug: "gml32", dir: "packages/gml32" },
  { name: "@gml-ts/gml31", slug: "gml31", dir: "packages/gml31" },
  { name: "@gml-ts/gml2", slug: "gml2", dir: "packages/gml2" },
];

/** The repository the site links to. */
export const REPOSITORY = "https://github.com/jjwtay/gml-ts";
