import { readdirSync, readFileSync } from "node:fs";

import { expect, it } from "vitest";

const PACKAGES = new URL("../../packages/", import.meta.url);

// With a range of one minor version, the next adapters of xmlez bring a second
// copy of `@xmlez/adapter`, and `instanceof XmlParseError` is false for the user.
it.each(readdirSync(PACKAGES))("packages/%s takes later 0.x versions of @xmlez/adapter", (name) => {
  const text = readFileSync(new URL(`${name}/package.json`, PACKAGES), "utf8");
  const { dependencies }: { dependencies: Record<string, string> } = JSON.parse(text);
  expect(dependencies["@xmlez/adapter"]).toMatch(/^>=0\.\d+\.\d+ <1\.0\.0$/);
});
