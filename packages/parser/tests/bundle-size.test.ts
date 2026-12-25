import { fileURLToPath } from "node:url";

import { build } from "vite";
import { describe, expect, it } from "vitest";

const ENTRY = "virtual:entry";

/** The names of the generated functions that a bundler keeps for `name` of an entry point. */
async function bundledFunctions(name: string, entryPoint: string): Promise<readonly string[]> {
  const source = fileURLToPath(new URL(`../src/${entryPoint}.ts`, import.meta.url));
  const result = await build({
    configFile: false,
    logLevel: "silent",
    plugins: [
      {
        name: "entry",
        resolveId: (id) => (id === ENTRY ? id : undefined),
        load: (id) =>
          id === ENTRY ? `export { ${name} } from ${JSON.stringify(source)};` : undefined,
      },
    ],
    build: {
      write: false,
      minify: false,
      rollupOptions: {
        input: ENTRY,
        external: /^@xmlez\//,
        preserveEntrySignatures: "strict",
      },
    },
  });
  const [first] = Array.isArray(result) ? result : [result];
  if (first === undefined || !("output" in first)) {
    throw new TypeError("there is no bundle");
  }
  return Array.from(
    first.output[0].code.matchAll(/^function ((?:parse|build)[A-Z]\w*)\(/gm),
    ([, found = ""]) => found,
  );
}

describe.each(["index", "gml2", "gml31", "gml32"])("a bundle of the entry point %s", (entry) => {
  it.each(["parseGml", "parseGmlStream"])("has no builders for %s", async (name) => {
    const functions = await bundledFunctions(name, entry);
    expect(functions).toContain("parsePoint");
    expect(functions.filter((one) => one.startsWith("build"))).toEqual([]);
  });

  it("has no parsers for buildGml", async () => {
    const functions = await bundledFunctions("buildGml", entry);
    expect(functions).toContain("buildPoint");
    expect(functions.filter((one) => one.startsWith("parse"))).toEqual([]);
  });
});
