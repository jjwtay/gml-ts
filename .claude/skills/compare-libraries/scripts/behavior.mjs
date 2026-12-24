/** What every library does with bad input and with other reference systems. */
import { cases } from "./cases.mjs";
import { tools } from "./tools.mjs";

const URN = "urn:ogc:def:crs:EPSG::4326";
const point = cases[0].xml;
const SYSTEMS = [
  "EPSG:4326",
  "EPSG:3857",
  "urn:ogc:def:crs:EPSG::4258",
  "urn:ogc:def:crs:EPSG::25832",
  "http://www.opengis.net/def/crs/EPSG/0/4326",
];
const inputs = {
  "error report of a service": `<ows:ExceptionReport xmlns:ows="http://www.opengis.net/ows/1.1" version="2.0.0"><ows:Exception exceptionCode="InvalidParameterValue"><ows:ExceptionText>bad type</ows:ExceptionText></ows:Exception></ows:ExceptionReport>`,
  "cut off XML": point.slice(0, -60),
  "no text": "",
  "a position that is no number": point.replace("50 10", "50 abc"),
  ...Object.fromEntries(
    SYSTEMS.map((name) => [`pos "50 10" in ${name}`, point.replace(URN, name)]),
  ),
};

for (const [name, xml] of Object.entries(inputs)) {
  console.log(`\n${name}`);
  for (const [tool, convert] of Object.entries(tools)) {
    try {
      const features = (await convert(xml))?.features;
      const text = JSON.stringify(features?.map(({ geometry }) => geometry)) ?? "nothing";
      console.log("  ", tool.padEnd(20), `${features?.length ?? 0} features`, text.slice(0, 120));
    } catch (error) {
      const text = error.message.slice(0, 140).replaceAll("\n", " ");
      console.log("  ", tool.padEnd(20), "error", text);
    }
  }
}
