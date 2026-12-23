/** Files written by other programs. The README next to them says where they are from. */
import { readdirSync, readFileSync } from "node:fs";

const FOLDER = new URL("./fixtures/", import.meta.url);

/** The names of the files, with their folders: `"citygml/a.gml"`. */
export const fixtures: readonly string[] = readdirSync(FOLDER)
  .flatMap((source) =>
    readdirSync(new URL(`${source}/`, FOLDER)).map((file) => `${source}/${file}`),
  )
  .filter((file) => /\.(?:gml|xml)$/.test(file));

export const readFixture = (name: string): string => readFileSync(new URL(name, FOLDER), "utf8");
