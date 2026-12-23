import { describe, expect, it } from "vitest";

import { amendedSchema } from "../generate/schema-amendments.ts";

const GEOMETRY = "http://schemas.opengis.net/gml/2.1.2/geometry.xsd";
const REQUIRED = '<attribute name="srsName" type="anyURI" use="required"/>';

describe("amendedSchema", () => {
  it("makes the srsName of collections in GML 2 optional", () => {
    const amended = amendedSchema(GEOMETRY, REQUIRED.repeat(4));
    expect(amended).not.toContain("required");
    expect(amended.match(/use="optional"/g)).toHaveLength(4);
  });

  it("does not change a schema without amendments", () => {
    expect(amendedSchema("http://example.com/a.xsd", REQUIRED)).toBe(REQUIRED);
  });

  it("throws when the schema does not have what is amended as often as expected", () => {
    expect(() => amendedSchema(GEOMETRY, REQUIRED)).toThrow(/geometry\.xsd: expected 4 .*found 1/);
  });
});
