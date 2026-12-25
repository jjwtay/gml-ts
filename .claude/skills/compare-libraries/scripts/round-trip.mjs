/** Reads GML and writes it again, with our packages and with Jsonix, and counts what is lost. */
import "./tools.mjs";
import { createRequire } from "node:module";

import { fromGeoJson } from "@gml-ts/geojson";
import { buildGml, parseGml } from "@gml-ts/parser";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import writeGeometry from "geojson-to-gml-3";
import GeoJSON from "ol/format/GeoJSON.js";
import GML32 from "ol/format/GML32.js";

import { cases } from "./cases.mjs";
import { fixtures } from "./fixtures.mjs";

const require = createRequire(import.meta.url);
const { Jsonix } = require("@mitre/jsonix");

const ISO = ["GMD", "GCO", "GTS", "GSS", "GSR"];
const MAPPINGS = {
  3.2: [
    "GML_3_2",
    ...ISO.map((name) => `${name}_2005_07`),
    ...ISO,
    "XLink_1_0",
    "SMIL_2_0",
    "SMIL_2_0_Language",
    "GMX",
    "SRV",
    "WFS_2_0",
    "Filter_2_0",
    "OWS_1_1_0",
  ],
  3.1: [
    "GML_3_1_1",
    "XLink_1_0",
    "SMIL_2_0",
    "SMIL_2_0_Language",
    "WFS_1_1_0",
    "Filter_1_1_0",
    "OWS_1_0_0",
  ],
  2: ["GML_2_1_2", "XLink_1_0"],
};

function mapping(name) {
  for (const packageName of ["@terrestris/ogc-schemas", "@terrestris/w3c-schemas"]) {
    try {
      return require(`${packageName}/lib/${name}.js`)[name];
    } catch (error) {
      if (error.code !== "MODULE_NOT_FOUND") {
        throw error;
      }
    }
  }
  return undefined;
}

const contexts = Object.fromEntries(
  Object.entries(MAPPINGS).map(([version, names]) => [
    version,
    new Jsonix.Context(names.map(mapping).filter(Boolean)),
  ]),
);

function jsonix(xml, version) {
  const context = contexts[version];
  const value = context.createUnmarshaller().unmarshalString(xml);
  return context.createMarshaller().marshalString(value);
}

/** How often each element and attribute is in `xml`. */
function census(xml) {
  const counts = new Map();
  const document = new DOMParser().parseFromString(xml, "text/xml");
  for (const element of document.getElementsByTagName("*")) {
    const attributes = [...element.attributes]
      .filter(({ name, localName }) => !name.startsWith("xmlns") && localName !== "schemaLocation")
      .map(({ localName, value }) => `@${localName}=${value.trim()}`);
    for (const key of [`{${element.namespaceURI}}${element.localName}`, ...attributes]) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}

function lost(xml, write) {
  try {
    const before = census(xml);
    const after = census(write(xml));
    let missing = 0;
    let total = 0;
    for (const [key, count] of before) {
      missing += Math.max(0, count - (after.get(key) ?? 0));
      total += count;
    }
    return `${missing}/${total}`;
  } catch (error) {
    return `error ${String(error.message ?? error).slice(0, 70)}`;
  }
}

/** The geometry of a case as a document of its own, with the namespaces it needs. */
function geometryOf(xml) {
  const [, geometry] = /geometryProperty>(.*)<\/\w+:geometryProperty>/s.exec(xml);
  const namespaces = [...xml.matchAll(/ xmlns(?::\w+)?="[^"]*"/g)].map(([text]) => text);
  return geometry.trim().replace(/^<[\w:]+/, (tag) => tag + [...new Set(namespaces)].join(""));
}

const versionOf = (xml) =>
  xml.includes("gml/3.2") ? "3.2" : xml.includes("BoundaryIs") ? "2" : "3.1";

console.log("Elements and attributes lost of all, single geometries:");
for (const { name, xml } of cases) {
  const geometry = geometryOf(xml);
  const ours = lost(geometry, (text) => buildGml(parseGml(text, adapter), adapter));
  const theirs = lost(geometry, (text) => jsonix(text, versionOf(xml)));
  console.log("  ", name.padEnd(38), "gml-ts", ours.padEnd(12), "jsonix", theirs);
}

console.log("\nThe same for the sample files:");
for (const { name, xml } of fixtures()) {
  const reports = [];
  const onReport = (report) => reports.push(report);
  const ours = lost(xml, (text) => buildGml(parseGml(text, adapter, { onReport }), adapter));
  const theirs = lost(xml, (text) => jsonix(text, versionOf(xml)));
  const note = reports.length > 0 ? ` (${reports.length} reported)` : "";
  console.log("  ", name.slice(0, 66).padEnd(66), "gml-ts", ours + note, " jsonix", theirs);
}

console.log("\nThe same polygon from GeoJSON to GML 3.2:");
const srsName = "urn:ogc:def:crs:EPSG::4326";
const polygon = {
  type: "Polygon",
  coordinates: [
    [
      [10, 50],
      [12, 50],
      [12, 52],
      [10, 50],
    ],
  ],
};
const feature = { type: "Feature", id: "r1", properties: { name: "A" }, geometry: polygon };
const APP = "http://e.x/app";
const writers = {
  "gml-ts": () =>
    buildGml(fromGeoJson(feature, { name: "Road", namespace: APP, prefix: "app" }), adapter),
  ol: () =>
    new GML32({ featureNS: APP, featureType: "Road", srsName }).writeFeatures(
      new GeoJSON().readFeatures(feature),
    ),
  "geojson-to-gml-3": () => writeGeometry(polygon, { srsName })(),
};
for (const [tool, write] of Object.entries(writers)) {
  try {
    console.log(`\n${tool}:\n${write().slice(0, 1200)}`);
  } catch (error) {
    console.log(`\n${tool}: error ${error.message}`);
  }
}
