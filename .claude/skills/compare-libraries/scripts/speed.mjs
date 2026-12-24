/** Times one library on a file of 8000 polygons, and prints a line of JSON. */
import { performance } from "node:perf_hooks";

import { tools } from "./tools.mjs";

const FEATURES = 8000;
const MAX_RUNS = 7;
const MAX_TIME = 9000;

function parcel(index) {
  const latitude = 40 + (index % 100) / 10;
  const longitude = 5 + (index % 70) / 10;
  const positions = Array.from({ length: 31 }, (_, corner) => {
    const angle = ((corner % 30) / 30) * 2 * Math.PI;
    const [y, x] = [latitude + Math.sin(angle) / 100, longitude + Math.cos(angle) / 100];
    return `${y.toFixed(6)} ${x.toFixed(6)}`;
  });
  return `<gml:featureMember><app:Parcel gml:id="p${index}"><app:name>Parcel ${index}</app:name><app:area>${index * 3}</app:area><app:geometryProperty><gml:Polygon gml:id="g${index}" srsName="urn:ogc:def:crs:EPSG::4326"><gml:exterior><gml:LinearRing><gml:posList>${positions.join(" ")}</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></app:geometryProperty></app:Parcel></gml:featureMember>`;
}

const tool = process.argv[2];
let convert = tools[tool];
if (tool === "ol") {
  // Only the right reader, as somebody who knows the version would do.
  const { default: GML32 } = await import("ol/format/GML32.js");
  const { default: GeoJSON } = await import("ol/format/GeoJSON.js");
  convert = (xml) => {
    const features = new GML32().readFeatures(xml, { featureProjection: "EPSG:4326" });
    return JSON.parse(new GeoJSON().writeFeatures(features));
  };
}

const xml = `<gml:FeatureCollection gml:id="fc" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:app="http://e.x/app">${Array.from({ length: FEATURES }, (_, index) => parcel(index)).join("")}</gml:FeatureCollection>`;
const times = [];
let found;
const begin = performance.now();
while (times.length < 2 || (times.length < MAX_RUNS && performance.now() - begin < MAX_TIME)) {
  const start = performance.now();
  const { features } = await convert(xml);
  times.push(performance.now() - start);
  found = features.length;
}
times.sort((a, b) => a - b);
console.log(
  JSON.stringify({
    tool,
    megabytes: Number((xml.length / 1e6).toFixed(1)),
    isComplete: found === FEATURES,
    runs: times.length,
    medianMs: Math.round(times[Math.floor(times.length / 2)]),
    bestMs: Math.round(times[0]),
    peakMb: Math.round(process.resourceUsage().maxRSS / 1024),
  }),
);
