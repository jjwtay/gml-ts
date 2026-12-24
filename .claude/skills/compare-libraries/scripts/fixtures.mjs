/** The sample files in the tests of the parser. The environment variable has the folder. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function fixtures() {
  const folder = process.env.GML_FIXTURES;
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap(({ name: group }) =>
      readdirSync(join(folder, group))
        .filter((file) => /\.(gml|xml)$/.test(file))
        .map((file) => ({
          group,
          name: `${group}/${file}`,
          xml: readFileSync(join(folder, group, file), "utf8"),
        })),
    );
}
