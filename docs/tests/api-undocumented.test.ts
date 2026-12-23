import { describe, expect, it } from "vitest";

import {
  API_PACKAGES,
  type ApiExport,
  extractApi,
  isGenerated,
  undocumented,
} from "../scripts/api.ts";
import { extractSample, ROOT } from "./sample.ts";

function exportIn(file: string, summary: string): ApiExport {
  return {
    name: "Placemark",
    kind: "interface",
    signature: "interface Placemark {}",
    doc: { summary, tags: [] },
    members: [],
    source: { file, line: 1 },
  };
}

describe("undocumented", () => {
  it("names exports without a doc comment", () => {
    expect(undocumented(extractSample())).toEqual(["Undocumented"]);
  }, 60_000);

  it("leaves out exports of generated modules", () => {
    const generated = exportIn("packages/gml32/src/generated/gml32.ts", "");
    const written = exportIn("packages/gml32/src/types.ts", "");
    expect(isGenerated(generated)).toBe(true);
    expect(isGenerated(written)).toBe(false);
    const pkg = {
      name: "@gml-ts/gml32",
      slug: "gml32",
      description: "",
      exports: [generated, written],
    };
    expect(undocumented(pkg)).toEqual(["Placemark"]);
    expect(undocumented({ ...pkg, exports: [generated] })).toEqual([]);
  });

  it("finds none in the gml-ts packages", () => {
    const missing = extractApi(API_PACKAGES, { root: ROOT }).flatMap((entry) =>
      undocumented(entry).map((name) => `${entry.name}: ${name}`),
    );
    expect(missing).toEqual([]);
  }, 60_000);
});
