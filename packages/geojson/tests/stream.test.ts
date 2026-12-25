import { parseGml, parseGmlStream } from "@gml-ts/parser";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { expect, it } from "vitest";

import { toGeoJson } from "../src/index.js";

const member = (id: string, position: string) =>
  `<gml:featureMember><app:Place gml:id="${id}"><app:at><gml:Point gml:id="p${id}"><gml:pos>${position}</gml:pos></gml:Point></app:at></app:Place></gml:featureMember>`;

it("converts the documents of parseGmlStream to the features of the whole", async () => {
  const xml = `<gml:FeatureCollection xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:app="urn:app">
    <gml:boundedBy><gml:Envelope srsName="urn:ogc:def:crs:EPSG::4326"><gml:lowerCorner>50 8</gml:lowerCorner><gml:upperCorner>53 14</gml:upperCorner></gml:Envelope></gml:boundedBy>
    ${member("a", "52.5 13.4")}${member("b", "50.1 8.7")}</gml:FeatureCollection>`;
  const features = [];
  for await (const document of parseGmlStream([xml], adapter, { batchSize: 1 })) {
    features.push(toGeoJson(document).features);
  }
  expect(features).toHaveLength(2);
  expect(features.flat()).toStrictEqual(toGeoJson(parseGml(xml, adapter)).features);
  // The longitude comes first in all of them, since each document has the bounds.
  expect(features[1]?.[0]?.geometry).toEqual({ type: "Point", coordinates: [8.7, 50.1] });
});
