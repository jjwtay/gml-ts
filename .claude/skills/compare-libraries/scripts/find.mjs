/** Finds packages for GML on npm, and marks those that `libraries.json` does not have. */
import { readFileSync } from "node:fs";

const QUERIES = [
  "gml",
  "gml parser",
  "gml geojson",
  "gml to geojson",
  "gml 3.2",
  "geography markup language",
  "keywords:gml",
  "citygml",
  "aixm",
  "wfs gml",
  "wfs parser",
  "ogc schemas",
];
const RELEVANT = /gml|geography markup|wfs|aixm|ogc/i;
/** GML is also the language of GameMaker, and a format for graphs. */
const OTHER_GML = /game\s?maker|graphml|@bscotch\//i;

const { compared, leftOut } = JSON.parse(
  readFileSync(new URL("../libraries.json", import.meta.url), "utf8"),
);

const found = new Map();
await Promise.all(
  QUERIES.map(async (query) => {
    const url = `https://registry.npmjs.org/-/v1/search?size=40&text=${encodeURIComponent(query)}`;
    const response = await fetch(url);
    if (!response.ok) {
      console.log(`SEARCH FAILED for "${query}": ${response.status}`);
      return;
    }
    for (const entry of (await response.json()).objects) {
      found.set(entry.package.name, entry);
    }
  }),
);

const statusOf = (name) =>
  name.startsWith("@gml-ts/")
    ? "ours"
    : name in compared
      ? "compared"
      : name in leftOut
        ? "left out"
        : "unlisted";

const relevant = [...found.values()]
  .filter(({ package: { name, description = "", keywords = [] } }) => {
    const text = [name, description, ...keywords].join(" ");
    return RELEVANT.test(text) && !OTHER_GML.test(text);
  })
  .toSorted((a, b) => (b.downloads?.monthly ?? 0) - (a.downloads?.monthly ?? 0));
for (const { package: entry, downloads } of relevant) {
  const { name, version, date = "", description = "" } = entry;
  console.log(
    `${statusOf(name).padEnd(9)} ${String(downloads?.monthly ?? "?").padStart(9)}/month  ${name} ${version} ${date.slice(0, 10)}  ${description.slice(0, 90)}`,
  );
}
