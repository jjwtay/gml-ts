/** Bundles every library for the browser. Writes `results/size.json`. */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

import { build } from "esbuild";

const ours = (entry, adapter) =>
  `import { parseGml } from "@gml-ts/parser${entry}"; import { toGeoJson } from "@gml-ts/geojson"; import { ${adapter === "domparser" ? "domParserAdapter" : "fastXmlParserAdapter"} as adapter } from "@xmlez/adapter-${adapter}"; globalThis.f = (x) => toGeoJson(parseGml(x, adapter));`;
const openLayers = (reader) =>
  `import G from "ol/format/${reader}.js"; import J from "ol/format/GeoJSON.js"; globalThis.f = (x) => new J().writeFeatures(new G().readFeatures(x));`;

const ENTRIES = {
  "gml-ts, all versions": ours("", "domparser"),
  "gml-ts, GML 2": ours("/gml2", "domparser"),
  "gml-ts, GML 3.1": ours("/gml31", "domparser"),
  "gml-ts, GML 3.2": ours("/gml32", "domparser"),
  "gml-ts, all versions, fast-xml-parser": ours("", "fast-xml-parser"),
  "ol, GML 3.2": openLayers("GML32"),
  "ol, WFS": openLayers("WFS"),
  "loaders.gl": `import { GMLLoaderWithParser as L } from "@loaders.gl/ogc/gml-loader"; globalThis.f = (x) => L.parseTextSync(x, { gml: { shape: "geojson" } });`,
  "s-gml": `import { GmlParser } from "@npm9912/s-gml/browser"; globalThis.f = (x) => new GmlParser().parse(x);`,
  gml2geojson: `import { parseGML } from "gml2geojson"; globalThis.f = parseGML;`,
  "@mesmon/gml2geojson": `import { parseGML } from "@mesmon/gml2geojson"; globalThis.f = parseGML;`,
};

const sizes = {};
await Promise.all(
  Object.entries(ENTRIES).map(async ([name, contents]) => {
    try {
      const { outputFiles } = await build({
        stdin: { contents, resolveDir: process.cwd() },
        bundle: true,
        minify: true,
        format: "esm",
        platform: "browser",
        write: false,
        logLevel: "silent",
      });
      sizes[name] = gzipSync(outputFiles[0].contents, { level: 9 }).length;
    } catch (error) {
      sizes[name] = `error: ${error.message.slice(0, 120).replaceAll("\n", " ")}`;
    }
  }),
);
const sorted = Object.fromEntries(Object.keys(ENTRIES).map((name) => [name, sizes[name]]));
for (const [name, size] of Object.entries(sorted)) {
  const text = typeof size === "number" ? `${(size / 1000).toFixed(1)} KB gzip` : size;
  console.log(name.padEnd(40), text);
}
writeFileSync("results/size.json", JSON.stringify(sorted));
