/** What is generated: one types package and one parser module per GML version. */

/** A GML version to generate types and a parser for. */
export interface GenerateTarget {
  /** The directory under `packages/`, and the name of the generated modules. */
  readonly name: string;
  /** The npm name of the types package. */
  readonly packageName: string;
  /** The URL of the schema to generate from; it and its imports are read from `schemas/`, or downloaded. */
  readonly schema: string;
  /** The warnings of the schema that are accepted; see `warnings.ts`. */
  readonly knownWarnings: readonly string[];
}

/** The generated modules of a target, relative to the repository root. */
export interface TargetFiles {
  readonly types: string;
  readonly parser: string;
}

/**
 * `gml:GenericMetaData` holds any text and elements. Its text is kept, whatever the
 * warning says: in `content` in GML 3.2, and in `value` in GML 3.1, where it is
 * written before the elements. GML 3.2 deprecates it.
 */
const GENERIC_META_DATA =
  'complexType "GenericMetaDataType": mixed content in an extension is not supported; text between child elements is not modelled';

export const TARGETS: readonly GenerateTarget[] = [
  {
    name: "gml2",
    packageName: "@gml-ts/gml2",
    // Not feature.xsd: gml.xsd includes it, and it includes gml.xsd, so
    // starting there declares each of its elements twice.
    schema: "http://schemas.opengis.net/gml/2.1.2/gml.xsd",
    knownWarnings: [],
  },
  {
    name: "gml31",
    packageName: "@gml-ts/gml31",
    schema: "http://schemas.opengis.net/gml/3.1.1/base/gml.xsd",
    knownWarnings: [GENERIC_META_DATA],
  },
  {
    name: "gml32",
    packageName: "@gml-ts/gml32",
    schema: "http://schemas.opengis.net/gml/3.2.1/gml.xsd",
    knownWarnings: [GENERIC_META_DATA],
  },
];

/** The targets called `names`, or all of them when there are none. Throws on a name no target has. */
export function selectTargets(names: readonly string[]): readonly GenerateTarget[] {
  if (names.length === 0) {
    return TARGETS;
  }
  return names.map((name) => {
    const target = TARGETS.find((candidate) => candidate.name === name);
    if (target === undefined) {
      const all = TARGETS.map((candidate) => candidate.name).join(", ");
      throw new Error(`Unknown target "${name}": expected one of ${all}`);
    }
    return target;
  });
}

/** Where the modules of `target` are written. */
export function targetFiles(target: GenerateTarget): TargetFiles {
  return {
    types: `packages/${target.name}/src/generated/${target.name}.ts`,
    parser: `packages/parser/src/generated/${target.name}.xml.ts`,
  };
}
