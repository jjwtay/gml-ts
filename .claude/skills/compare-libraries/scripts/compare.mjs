/**
 * Runs the whole comparison: `node compare.mjs <empty directory> [--local]`.
 *
 * It installs the newest versions of the other libraries in the directory, with our
 * published packages, or with those of this working tree for `--local`. All output
 * goes to `results/` in there.
 */
import { execFile, execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const SKILL = fileURLToPath(new URL("..", import.meta.url));
const REPOSITORY = resolve(SKILL, "../../..");
const PACKAGES = ["gml2", "gml31", "gml32", "parser", "geojson"];
const SPEED_TOOLS = ["gml-ts", "ol", "loaders.gl", "s-gml"];
const CHECKS = ["geometry", "files", "behavior", "round-trip", "size"];

const args = process.argv.slice(2);
const isLocal = args.includes("--local");
const directory = args.find((arg) => !arg.startsWith("--"));
if (directory === undefined) {
  throw new Error("say in which empty directory to work");
}
const work = resolve(directory);
mkdirSync(work, { recursive: true });
if (readdirSync(work).length > 0) {
  throw new Error(`${work} is not empty`);
}
const results = join(work, "results");
mkdirSync(results);

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const npm = (options, cwd = work) =>
  execFileSync("npm", ["--loglevel=error", ...options], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });

/** What to install for our packages. */
function ourPackages() {
  if (!isLocal) {
    return ["@gml-ts/parser@latest", "@gml-ts/geojson@latest"];
  }
  const packed = join(work, "packed");
  mkdirSync(packed);
  npm(["run", "build"], REPOSITORY);
  for (const name of PACKAGES) {
    npm(["pack", "-w", `packages/${name}`, "--pack-destination", packed], REPOSITORY);
  }
  return readdirSync(packed).map((file) => join(packed, file));
}

function install() {
  writeFileSync(join(work, "package.json"), '{ "private": true, "type": "module" }');
  const { compared } = readJson(join(SKILL, "libraries.json"));
  // The packages of loaders.gl only work together in the same version.
  const loaders = npm(["view", "@loaders.gl/ogc", "version"]).trim();
  const adapters = readJson(join(REPOSITORY, "package.json")).devDependencies;
  const names = ["@xmlez/adapter-domparser", "@xmlez/adapter-fast-xml-parser"];
  const packages = [
    ...Object.keys(compared).filter((name) => !name.startsWith("@loaders.gl/")),
    `@loaders.gl/ogc@${loaders}`,
    `@loaders.gl/core@${loaders}`,
    "apache-arrow",
    "jsdom",
    "esbuild",
    ...names.map((name) => `${name}@${adapters[name]}`),
    ...ourPackages(),
  ];
  // The code of others: nothing of it may run while it is installed.
  npm([
    "install",
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
    "--legacy-peer-deps",
    ...packages,
  ]);
  return Object.fromEntries(
    [...Object.keys(compared), "@gml-ts/parser", "@gml-ts/geojson"].map((name) => [
      name,
      readJson(join(work, "node_modules", name, "package.json")).version,
    ]),
  );
}

const env = { ...process.env, GML_FIXTURES: join(REPOSITORY, "packages/parser/tests/fixtures") };
const failed = [];

/** Runs a script in the directory, and gives what it printed. */
async function script(name, ...options) {
  const label = [name, ...options].join(" ");
  try {
    const { stdout } = await run(process.execPath, [`${name}.mjs`, ...options], {
      cwd: work,
      env,
      timeout: 120_000,
      maxBuffer: 2 ** 26,
    });
    return stdout;
  } catch (error) {
    failed.push(label);
    return `FAILED: ${label}\n${error.stdout ?? ""}\n${error.stderr ?? error.message}`;
  }
}

const versions = install();
for (const file of readdirSync(join(SKILL, "scripts"))) {
  copyFileSync(join(SKILL, "scripts", file), join(work, file));
}

await Promise.all(
  CHECKS.map(async (name) => {
    writeFileSync(join(results, `${name}.txt`), await script(name));
  }),
);
// One after the other, and after everything else, so that they do not disturb each other.
const speed = {};
for (const tool of SPEED_TOOLS) {
  const output = await script("speed", tool);
  try {
    speed[tool] = JSON.parse(output);
  } catch {
    speed[tool] = { error: output.slice(0, 300) };
  }
}

const read = (name) => {
  const path = join(results, `${name}.json`);
  return existsSync(path) ? readJson(path) : {};
};
const summary = {
  date: new Date().toISOString().slice(0, 10),
  node: process.version,
  ours: isLocal ? "working tree" : "published",
  versions,
  geometry: read("geometry"),
  size: read("size"),
  speed,
};
writeFileSync(join(results, "summary.json"), `${JSON.stringify(summary, null, 2)}\n`);

const before = readJson(join(SKILL, "previous.json"));
const changes = [];
for (const [name, version] of Object.entries(versions)) {
  if (before.versions[name] !== version) {
    changes.push(`${name}: ${before.versions[name] ?? "not compared"} -> ${version}`);
  }
}
for (const [tool, verdicts] of Object.entries(summary.geometry)) {
  for (const [name, verdict] of Object.entries(verdicts)) {
    const old = before.geometry[tool]?.[name];
    if (old !== verdict) {
      changes.push(`${tool}, ${name}: ${old ?? "not compared"} -> ${verdict}`);
    }
  }
}
for (const [name, size] of Object.entries(summary.size)) {
  const old = before.size[name];
  if (typeof size !== typeof old || Math.abs(size / old - 1) > 0.05) {
    changes.push(`size of ${name}: ${old ?? "not compared"} -> ${size} bytes`);
  }
}

const count = (tool, wanted) =>
  Object.values(summary.geometry[tool]).filter((verdict) => wanted.includes(verdict)).length;
console.log("Versions:", JSON.stringify(versions));
console.log("\nCorrect, and with swapped axes counted too:");
for (const [tool, verdicts] of Object.entries(summary.geometry)) {
  const total = Object.keys(verdicts).length;
  const both = count(tool, ["ok", "swapped"]);
  console.log(" ", tool.padEnd(20), `${count(tool, ["ok"])}/${total}, ${both}/${total}`);
}
console.log("\nSpeed, one library at a time:");
for (const [tool, { medianMs, bestMs, peakMb, megabytes, isComplete, error }] of Object.entries(
  speed,
)) {
  const text = error
    ? error
    : `median ${medianMs} ms, best ${bestMs} ms, peak ${peakMb} MB, for ${megabytes} MB${isComplete ? "" : ", FEATURES MISSING"}`;
  console.log(" ", tool.padEnd(20), text);
}
console.log("\nSize in the browser, gzip:");
for (const [name, size] of Object.entries(summary.size)) {
  const text = typeof size === "number" ? `${(size / 1000).toFixed(1)} KB` : size;
  console.log(" ", name.padEnd(40), text);
}
console.log(`\nChanged since ${before.date} (${before.ours}):`);
console.log(changes.length > 0 ? changes.map((line) => `  ${line}`).join("\n") : "  nothing");
console.log(`\nEverything is in ${results}`);
if (failed.length > 0) {
  console.log(`FAILED, so not compared: ${failed.join(", ")}`);
  process.exitCode = 1;
}
