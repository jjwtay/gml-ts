import { describe, expect, it } from "vitest";

import { selectTargets, TARGETS } from "../generate/targets.ts";

describe("selectTargets", () => {
  it("selects every target when none is named", () => {
    expect(selectTargets([])).toEqual(TARGETS);
  });

  it("selects the named targets", () => {
    expect(selectTargets(["gml2"]).map((target) => target.name)).toEqual(["gml2"]);
  });

  it("throws on a name that is not a target", () => {
    expect(() => selectTargets(["gml9"])).toThrow(/Unknown target "gml9".*gml2, gml31, gml32/);
  });
});
