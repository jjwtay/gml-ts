/** Runs every library on the sample files of our tests, which other projects made. */
import { fixtures } from "./fixtures.mjs";
import { tools } from "./tools.mjs";

const AIXM = "http://www.aixm.aero/schema/5.1.1";
const geometryElements = Object.fromEntries(
  ["Point", "Curve", "Surface"].flatMap((kind) => [
    [`{${AIXM}}${kind}`, kind],
    [`{${AIXM}}Elevated${kind}`, kind],
  ]),
);

const isPosition = (value) => Array.isArray(value) && typeof value[0] === "number";
function positions(value) {
  if (Array.isArray(value)) {
    return isPosition(value) ? 1 : value.reduce((sum, item) => sum + positions(item), 0);
  }
  return value ? positions(value.geometries ?? value.coordinates ?? []) : 0;
}

for (const { name, group, xml } of fixtures()) {
  console.log(`\n${name}`);
  const isAixm = group === "aixm";
  const options = {
    parse: isAixm ? { geometryElements } : {},
    convert: {
      reproject: false,
      errors: "report",
      onReport: () => {},
      ...(isAixm ? { geometrySearch: "nested" } : {}),
    },
  };
  for (const [tool, convert] of Object.entries(tools)) {
    try {
      const features = (await convert(xml, options))?.features ?? [];
      const withGeometry = features.filter(({ geometry }) => geometry);
      const broken = withGeometry.filter(({ geometry }) =>
        /null|\[\]/.test(JSON.stringify(geometry)),
      ).length;
      const count = withGeometry.reduce((sum, { geometry }) => sum + positions(geometry), 0);
      console.log(
        "  ",
        tool.padEnd(20),
        `features ${features.length}, with geometry ${withGeometry.length}, positions ${count}${broken ? `, BROKEN ${broken}` : ""}`,
      );
    } catch (error) {
      console.log("  ", tool.padEnd(20), "error", error.message.slice(0, 90));
    }
  }
}
