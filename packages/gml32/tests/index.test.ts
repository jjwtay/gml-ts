import { describe, expectTypeOf, it } from "vitest";

import type { FeatureCollection, Point, Polygon } from "../src/index.js";

describe("@gml-ts/gml32", () => {
  it("types elements by their kind", () => {
    expectTypeOf<Point["kind"]>().toEqualTypeOf<"Point">();
    expectTypeOf<FeatureCollection["kind"]>().toEqualTypeOf<"FeatureCollection">();
  });

  it("has the ring elements of GML 3", () => {
    expectTypeOf<Polygon>().toHaveProperty("exterior");
  });

  it("does not require a gml:id on geometries, as its schema does not", () => {
    expectTypeOf<{ kind: "Point"; pos: { value: number[] } }>().toExtend<Point>();
  });

  it("accepts a geometry written as an object", () => {
    const point: Point = { kind: "Point", id: "p1", pos: { value: [52.5, 13.4] } };
    expectTypeOf(point).toEqualTypeOf<Point>();
  });
});
