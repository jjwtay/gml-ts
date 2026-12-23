import { describe, expectTypeOf, it } from "vitest";

import type { Point, Polygon } from "../src/index.js";

describe("@gml-ts/gml2", () => {
  it("types elements by their kind", () => {
    expectTypeOf<Point["kind"]>().toEqualTypeOf<"Point">();
  });

  it("has the ring elements that GML 3 replaced", () => {
    expectTypeOf<Polygon>().toHaveProperty("outerBoundaryIs");
    expectTypeOf<Polygon>().not.toHaveProperty("exterior");
  });

  it("accepts a geometry written as an object", () => {
    const point: Point = { kind: "Point", coordinates: { value: "1,2" } };
    expectTypeOf(point).toEqualTypeOf<Point>();
  });
});
