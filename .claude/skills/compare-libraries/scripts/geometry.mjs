/** Scores every library on the cases. Writes `results/geometry.json`. */
import { writeFileSync } from "node:fs";

import { cases, props } from "./cases.mjs";
import { checkJudge, judge } from "./judge.mjs";
import { tools } from "./tools.mjs";

checkJudge(cases);
const results = {};
for (const [tool, convert] of Object.entries(tools)) {
  results[tool] = {};
  for (const { name, xml, want, geometryName } of cases) {
    let verdict;
    let detail = "";
    try {
      const options = geometryName ? { convert: { geometry: geometryName } } : {};
      const features = (await convert(xml, options))?.features;
      verdict = features?.length ? judge(features[0].geometry, want) : "no feature";
      detail = verdict === "wrong" ? JSON.stringify(features[0].geometry).slice(0, 130) : "";
    } catch (error) {
      verdict = "error";
      detail = error.message.slice(0, 90);
    }
    results[tool][name] = { verdict, detail };
  }
}

for (const { group, name } of cases) {
  console.log(`\n[${group}] ${name}`);
  for (const tool of Object.keys(tools)) {
    const { verdict, detail } = results[tool][name];
    console.log("   ", tool.padEnd(20), verdict, detail);
  }
}
const groups = [...new Set(cases.map(({ group }) => group))];
console.log(`\nCorrect of ${cases.length}, and in brackets with swapped ones:`);
for (const tool of Object.keys(tools)) {
  const count = (names, verdicts) =>
    names.filter((name) => verdicts.includes(results[tool][name].verdict)).length;
  const score = (items) => {
    const names = items.map(({ name }) => name);
    return `${count(names, ["ok"])}/${names.length} (${count(names, ["ok", "swapped"])})`;
  };
  const parts = groups.map((group) => `${group} ${score(cases.filter((c) => c.group === group))}`);
  console.log(tool.padEnd(20), `all ${score(cases)}  `, parts.join("  "));
}
console.log("\nProperties of the same two features:");
for (const [tool, convert] of Object.entries(tools)) {
  try {
    const { features } = await convert(props);
    console.log(tool.padEnd(20), JSON.stringify(features.map(({ properties }) => properties)));
  } catch (error) {
    console.log(tool.padEnd(20), "error", error.message.slice(0, 100));
  }
}
const verdicts = Object.entries(results).map(([tool, byCase]) => [
  tool,
  Object.fromEntries(Object.entries(byCase).map(([name, { verdict }]) => [name, verdict])),
]);
writeFileSync("results/geometry.json", JSON.stringify(Object.fromEntries(verdicts)));
