/**
 * Generates the types of each GML version from its schema, and the parser of
 * each version from those types.
 *
 * Run `npm run generate` after changing a schema or updating `@xmlez/*`. With
 * `--check` (`npm run generate:check`) nothing is written, and the exit code is
 * 1 when a generated module is out of date. Names of targets, as in
 * `npm run generate -- gml2`, generate those only.
 *
 * Each target has a process of its own, since generating a parser keeps one
 * busy for a while.
 */
import { spawn } from "node:child_process";
import { once } from "node:events";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { downloadSchemas } from "./generate/downloaded-schemas.ts";
import { emit } from "./generate/output.ts";
import { generateParserModule } from "./generate/parser-module.ts";
import { type GenerateTarget, selectTargets, targetFiles } from "./generate/targets.ts";
import { generateTypesModule } from "./generate/types-module.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const args = process.argv.slice(2);
const check = args.includes("--check");
const targets = selectTargets(args.filter((arg) => arg !== "--check"));

async function update(file: string, code: string): Promise<boolean> {
  const current = await emit(path.join(root, file), code, check);
  console.log(`${current ? "Up to date" : check ? "Out of date" : "Wrote"}: ${file}`);
  return current;
}

/** Generates the modules of `target`. Returns whether they are up to date now. */
async function generateTarget(target: GenerateTarget): Promise<boolean> {
  const files = targetFiles(target);
  const typesCurrent = await update(files.types, await generateTypesModule(target, root));
  // The parser is generated from the types on disk, which `--check` leaves out of date.
  if (!typesCurrent && check) {
    return false;
  }
  return (await update(files.parser, generateParserModule(target, root))) || !check;
}

/** Runs this script for `target` alone. Returns whether it succeeded. */
async function runInProcess(target: GenerateTarget): Promise<boolean> {
  const child = spawn(
    process.execPath,
    [import.meta.filename, target.name, ...(check ? ["--check"] : [])],
    { stdio: "inherit" },
  );
  const [code] = await once(child, "exit");
  return code === 0;
}

const [only] = targets;
if (targets.length === 1 && only !== undefined) {
  if (!(await generateTarget(only))) {
    console.error("Run `npm run generate` to update the generated modules.");
    process.exitCode = 1;
  }
} else {
  // First, so that no two processes download the same schema.
  await downloadSchemas(root);
  const succeeded = await Promise.all(targets.map(runInProcess));
  if (succeeded.includes(false)) {
    process.exitCode = 1;
  }
}
