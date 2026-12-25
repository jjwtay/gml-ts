/**
 * Uses the built packages as an application does: every entry point, in plain
 * Node.js. The tests read the sources, and their tools need a newer Node.js than
 * the packages do. Run `npm run build` first.
 *
 * This is JavaScript, since the oldest Node.js of the packages runs no TypeScript.
 */
import assert from "node:assert/strict";
import { createReadStream, readdirSync, readFileSync } from "node:fs";
import process from "node:process";

import { fromGeoJson, toGeoJson } from "@gml-ts/geojson";
import * as types2 from "@gml-ts/gml2";
import * as types31 from "@gml-ts/gml31";
import * as types32 from "@gml-ts/gml32";
import { buildGml, featuresOf, parseGml, parseGmlStream } from "@gml-ts/parser";
import * as gml2 from "@gml-ts/parser/gml2";
import * as gml31 from "@gml-ts/parser/gml31";
import * as gml32 from "@gml-ts/parser/gml32";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";

const resolved = import.meta.resolve("@gml-ts/parser");
assert.match(resolved, /\/dist\/index\.js$/, `not the built package: ${resolved}`);

for (const types of [types2, types31, types32]) {
  assert.equal(typeof types, "object");
}

const FIXTURES = new URL("../packages/parser/tests/fixtures/openlayers/", import.meta.url);
const files = readdirSync(FIXTURES).filter((file) => file.endsWith(".xml"));
assert.ok(files.length > 0, "there are no files to read");
const entryPoints = { 2: gml2, 3.1: gml31, 3.2: gml32 };
for (const file of files) {
  const document = parseGml(readFileSync(new URL(file, FIXTURES), "utf8"), adapter);
  const built = buildGml(document, adapter);
  assert.deepEqual(parseGml(built, adapter), document, file);
  assert.deepEqual(entryPoints[document.version].parseGml(built, adapter), document, file);
  const features = [...featuresOf(document)].map(({ feature }) => feature);
  assert.ok(features.length > 0, `${file} has no features`);
  const streamed = [];
  for await (const part of parseGmlStream(createReadStream(new URL(file, FIXTURES)), adapter, {
    batchSize: 1,
  })) {
    streamed.push(...[...featuresOf(part)].map(({ feature }) => feature));
  }
  assert.deepEqual(streamed, features, `${file} in parts`);
}

const geojson = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      id: "a",
      properties: { "@type": "Place", name: "x" },
      geometry: { type: "Point", coordinates: [13.4, 52.5] },
    },
  ],
};
for (const version of Object.keys(entryPoints)) {
  const xml = buildGml(fromGeoJson(geojson, { version }), adapter);
  assert.deepEqual(toGeoJson(parseGml(xml, adapter)), geojson, `GeoJSON as GML ${version}`);
}

console.log(`The built packages work in Node.js ${process.version}: ${files.length} files read.`);
