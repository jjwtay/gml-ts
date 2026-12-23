import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { detectGmlVersion } from "../src/index.js";
import { GEOMETRY_31, ROAD_2, ROADS_32 } from "./documents.js";

const GML = "http://www.opengis.net/gml";
const detect = (xml: string) => detectGmlVersion(xml, adapter);

const point = (location: string) =>
  `<Point xmlns="${GML}" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="${GML} http://schemas.opengis.net/gml/${location}"><coordinates>1,2</coordinates></Point>`;

describe("detectGmlVersion", () => {
  it("knows GML 3.2 by its namespace", () => {
    expect(detect(ROADS_32)).toBe("3.2");
    expect(detect('<w:FeatureCollection xmlns:w="http://www.opengis.net/wfs/2.0"/>')).toBe("3.2");
  });

  it("tells GML 2 and 3.1 apart by the elements that only one has", () => {
    expect(detect(ROAD_2)).toBe("2");
    expect(detect(GEOMETRY_31)).toBe("3.1");
  });

  it("goes by the schema location when the elements do not tell", () => {
    expect(detect(point("3.1.1/base/gml.xsd"))).toBe("3.1");
    expect(detect(point("2.1.2/geometry.xsd"))).toBe("2");
  });

  it("takes elements that GML 3 deprecates as GML 2, and nothing as 3.1", () => {
    expect(detect(`<Point xmlns="${GML}"><coordinates>1,2</coordinates></Point>`)).toBe("2");
    expect(detect(`<MultiPoint xmlns="${GML}"/>`)).toBe("3.1");
  });

  it("takes a document without GML as 3.2", () => {
    expect(detect("<a/>")).toBe("3.2");
  });
});
