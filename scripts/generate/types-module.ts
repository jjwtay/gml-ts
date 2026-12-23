/** Generates a target's TypeScript types from its schema with `@xmlez/xsd-codegen`. */
import path from "node:path";

import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { generateTypesFromXsd } from "@xmlez/xsd-codegen";

import { DOWNLOADED_SCHEMAS, downloadedSchema, schemaCacheDir } from "./downloaded-schemas.ts";
import { amendedSchema } from "./schema-amendments.ts";
import type { GenerateTarget } from "./targets.ts";
import { vendoredSchemaLoader } from "./vendored-schemas.ts";
import { checkWarnings } from "./warnings.ts";

/** Reads a schema from its committed copy, or downloads one that has none, and amends it. */
function schemaLoader(root: string): (location: string) => Promise<string> {
  const vendored = vendoredSchemaLoader(path.join(root, "schemas"));
  return async (location) => {
    const sha256 = DOWNLOADED_SCHEMAS[location];
    const schema = await (sha256 === undefined
      ? vendored(location)
      : downloadedSchema(location, sha256, schemaCacheDir(root)));
    return amendedSchema(location, schema);
  };
}

/** The types module of `target`. Throws when its schema has a warning that is not known. */
export async function generateTypesModule(target: GenerateTarget, root: string): Promise<string> {
  const { code, diagnostics } = await generateTypesFromXsd(target.schema, {
    adapter: fastXmlParserAdapter,
    load: schemaLoader(root),
  });
  checkWarnings(target.schema, diagnostics, target.knownWarnings);
  return code;
}
