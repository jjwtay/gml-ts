import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { featuresOf, parseGml } from "../src/index.js";
import { GEOMETRY_31, ROADS_32 } from "./documents.js";

describe("featuresOf", () => {
  it("visits every feature, also those in others, with what they are in", () => {
    const visited = [...featuresOf(parseGml(ROADS_32, adapter))];
    expect(visited.map(({ feature }) => feature.name)).toEqual(["Road", "Person"]);
    expect(visited.map(({ parents }) => parents.map(({ name }) => name))).toEqual([
      ["FeatureCollection"],
      ["FeatureCollection", "Road"],
    ]);
  });

  it("finds none in a geometry", () => {
    expect([...featuresOf(parseGml(GEOMETRY_31, adapter))]).toEqual([]);
  });
});
