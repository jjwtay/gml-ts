import { describe, expect, it } from "vitest";

import { usePackageImport } from "../generate/package-import.ts";

describe("usePackageImport", () => {
  it("replaces the relative import of the types module with the package name", () => {
    const code =
      'import type * as $gml32 from "../../../gml32/src/generated/gml32.js";\nexport {};\n';
    expect(usePackageImport(code, "../../../gml32/src/generated/gml32.js", "@gml-ts/gml32")).toBe(
      'import type * as $gml32 from "@gml-ts/gml32";\nexport {};\n',
    );
  });

  it("throws when the import is missing", () => {
    expect(() => usePackageImport("export {};\n", "./types.js", "@gml-ts/gml32")).toThrow(
      /expected exactly one import of "\.\/types\.js", found 0/,
    );
  });

  it("throws when the import appears more than once", () => {
    const line = 'import type * as $a from "./types.js";\n';
    expect(() => usePackageImport(line + line, "./types.js", "@gml-ts/gml32")).toThrow(/found 2/);
  });
});
