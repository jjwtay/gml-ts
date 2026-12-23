import type { GmlVersion as ParserGmlVersion } from "@gml-ts/parser";
import { describe, expectTypeOf, it } from "vitest";

import type { GmlVersion } from "../src/index.js";

describe("@gml-ts/geojson", () => {
  it("has the versions of the parser", () => {
    expectTypeOf<GmlVersion>().toEqualTypeOf<ParserGmlVersion>();
  });
});
