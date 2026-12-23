# Contributing

gml-ts is an npm workspaces monorepo: every package lives in `packages/*`,
and this site lives in `docs/`. The conventions are in
[AGENTS.md](https://github.com/jjwtay/gml-ts/blob/main/AGENTS.md); in short,
changes are test-driven, strictly typed, linted with oxlint and formatted
with oxfmt.

## Commands

```sh
npm install
npm run generate    # types from the schemas, then parsers from the types
npm test            # vitest: runtime and type-level tests
npm run typecheck   # tsc --noEmit for every package and the scripts
npm run lint        # oxlint, zero warnings
npm run format      # oxfmt
npm run build       # tsc -> packages/*/dist
npm run smoke       # uses the built packages in plain Node.js
npm run docs:build  # this site, into docs/.vitepress/dist
npm run check       # all of the above, as CI runs them
```

`.github/workflows/ci.yml` runs `npm run check` on every pull request and on
every push to `main`. The tools need Node.js 24 and the packages only 20, so it
also builds the packages and runs `npm run smoke` in Node.js 20.

## Generated code

Everything under `packages/*/src/generated/` is written by
`npm run generate` and committed. Do not edit it; change the generator
(`scripts/generate/`), or update `@xmlez/xsd-codegen` and `@xmlez/xml-docs`,
and run the script again. `npm run generate:check`, part of `npm run check`,
fails when the committed modules are out of date.

The schemas in `schemas/<host>/<path>` are unmodified copies of the published
files, laid out by their URL. To add a schema, save it at the path of its URL
and add a target to `scripts/generate/targets.ts`.

Only schemas with the OGC's copyright are in the repository. Those of ISO 19139,
SMIL and the W3C do not say that a copy may be kept. `npm run generate` and
`npm run generate:check` download them the first time and keep them in
`node_modules/.cache/`, so they need the network once after each `npm ci`.
The SHA-256 of each is pinned in `scripts/generate/downloaded-schemas.ts`, and
generation fails when the published file is another one. To take a new
version, review what it changes, update the hash and generate again.

Where a schema is narrower than real files, `scripts/generate/schema-amendments.ts`
changes it before the types are generated. So far that is the `srsName` of
collections in GML 2.

A warning of the generator stops it, unless it is in the `knownWarnings` of the
target. Name a target to generate only that: `npm run generate -- gml2`.

## Releasing

All `@gml-ts/*` packages share one version, managed with
[changesets](https://github.com/changesets/changesets):

```sh
npm run changeset   # describe a change that should be released; commit the file
npm run version     # apply pending changesets: versions, changelogs, lockfile
npm run release     # clean, npm run check, then publish what is not on npm yet
```

Packages are published with only `dist`. In this repository each package's
`exports` also has a `@gml-ts/source` condition pointing at its TypeScript
source, so that tests never need a build; `scripts/source-condition.ts`
removes it from `package.json` while a package is packed (`prepack`) and
puts it back afterwards (`postpack`).

## Test fixtures

`packages/parser/tests/fixtures/` holds unmodified files of other projects:
OpenLayers, GDAL, CityGML and AIXM. Each folder has the licence of its files, and a
`README.md` that says where they are from. Each file is read and written again, and
has to contain the same elements, attributes and text. Add files only when their
licence allows redistribution.
