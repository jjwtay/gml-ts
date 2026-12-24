/** Every library as a function from GML to a GeoJSON FeatureCollection. */
import { createRequire } from "node:module";

import { JSDOM } from "jsdom";

const { window } = new JSDOM("");
for (const name of ["DOMParser", "XMLSerializer", "Node", "Document", "Element"]) {
  globalThis[name] = window[name];
}
globalThis.document = window.document;

// Some of the libraries write to the console when they are loaded.
const { log } = console;
console.log = () => {};
const { parseGml } = await import("@gml-ts/parser");
const { toGeoJson } = await import("@gml-ts/geojson");
const { fastXmlParserAdapter } = await import("@xmlez/adapter-fast-xml-parser");
const [GML2, GML3, GML32, WFS, GeoJSON] = (
  await Promise.all(
    ["GML2", "GML3", "GML32", "WFS", "GeoJSON"].map((name) => import(`ol/format/${name}.js`)),
  )
).map((module) => module.default);
const { GmlParser } = await import("@npm9912/s-gml");
const { GMLLoaderWithParser } = await import("@loaders.gl/ogc/gml-loader");
const small = createRequire(import.meta.url)("gml2geojson");
const mesmon = await import("@mesmon/gml2geojson");
console.log = log;

function collection(value) {
  if (value === undefined || value === null) {
    return null;
  }
  if (value.type === "FeatureCollection") {
    return value;
  }
  const feature =
    value.type === "Feature" ? value : { type: "Feature", properties: {}, geometry: value };
  return { type: "FeatureCollection", features: [feature] };
}

const amount = (result) =>
  result === undefined
    ? -1
    : result.features.length + 1000 * result.features.filter(({ geometry }) => geometry).length;

/** OpenLayers has a reader for each version: takes the one that finds the most. */
function openLayers(xml) {
  const isOld = xml.includes("BoundaryIs") || xml.includes("<gml:coordinates");
  const gml2 = [() => new WFS({ gmlFormat: new GML2() }), () => new GML2()];
  const readers = xml.includes("gml/3.2")
    ? [() => new WFS({ version: "2.0.0" }), () => new GML32()]
    : [...(isOld ? gml2 : []), () => new WFS(), () => new GML3(), ...gml2.toReversed()];
  let best;
  let failure;
  for (const reader of readers) {
    try {
      const features = reader().readFeatures(xml, { featureProjection: "EPSG:4326" });
      const result = JSON.parse(new GeoJSON().writeFeatures(features));
      best = amount(result) > amount(best) ? result : best;
    } catch (error) {
      failure = error;
    }
  }
  if (best === undefined) {
    throw failure;
  }
  return best;
}

export const tools = {
  "gml-ts": (xml, { parse, convert } = {}) =>
    collection(toGeoJson(parseGml(xml, fastXmlParserAdapter, parse), convert)),
  ol: openLayers,
  "loaders.gl": (xml) =>
    collection(GMLLoaderWithParser.parseTextSync(xml, { gml: { shape: "geojson" } })),
  "s-gml": async (xml) => collection(await new GmlParser().parse(xml)),
  gml2geojson: (xml) => collection(small.parseGML(xml)),
  "@mesmon/gml2geojson": (xml) => collection(mesmon.parseGML(xml)),
};
