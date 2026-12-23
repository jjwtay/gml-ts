import { describe, expect, it } from "vitest";

import {
  CoordinatesError,
  formatCoordinates,
  formatPosList,
  parseCoordinates,
  parsePosList,
} from "../src/index.js";

describe("parseCoordinates", () => {
  it("reads tuples", () => {
    expect(parseCoordinates({ value: " 1,2 3,4\n5,6 " })).toEqual([
      [1, 2],
      [3, 4],
      [5, 6],
    ]);
    expect(parseCoordinates({ value: "1, 2 3 ,4" })).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(parseCoordinates(undefined)).toEqual([]);
  });

  it("follows the separators of the element", () => {
    const value = "1,5;2,5|3;4";
    expect(parseCoordinates({ value, decimal: ",", cs: ";", ts: "|" })).toEqual([
      [1.5, 2.5],
      [3, 4],
    ]);
    expect(parseCoordinates({ value: "1 2,3 4", cs: " ", ts: "," })).toEqual([
      [1, 2],
      [3, 4],
    ]);
  });

  it("throws on what is not a number", () => {
    expect(() => parseCoordinates({ value: "1,x" })).toThrow(CoordinatesError);
    expect(() => parseCoordinates({ value: "1" })).toThrow(CoordinatesError);
  });
});

describe("parsePosList", () => {
  it("groups the numbers by the dimension", () => {
    expect(parsePosList([1, 2, 3, 4])).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(parsePosList([1, 2, 3, 4, 5, 6], 3)).toEqual([
      [1, 2, 3],
      [4, 5, 6],
    ]);
  });

  it("throws when the numbers do not fit it", () => {
    expect(() => parsePosList([1, 2, 3])).toThrow(CoordinatesError);
    expect(() => parsePosList([1, 2], 0)).toThrow(CoordinatesError);
    expect(() => parsePosList([1, Number.NaN])).toThrow(CoordinatesError);
  });
});

describe("the writers", () => {
  it("are the reverse of the readers", () => {
    const positions = [
      [1, 2],
      [3, 4.5],
    ];
    expect(formatCoordinates(positions)).toBe("1,2 3,4.5");
    expect(formatPosList(positions)).toEqual([1, 2, 3, 4.5]);
  });

  it("throw on numbers that are not finite and on mixed dimensions", () => {
    expect(() => formatCoordinates([[1, Infinity]])).toThrow(CoordinatesError);
    expect(() =>
      formatPosList([
        [1, 2],
        [1, 2, 3],
      ]),
    ).toThrow(CoordinatesError);
  });
});
