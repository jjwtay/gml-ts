# AGENTS.md

## Project Overview

This repository houses the `@gml-ts` packages: TypeScript types generated from the GML XML Schemas, one package per supported GML version, and a parser package built on them. Every package lives under `packages/*`.

- **`@gml-ts/gml2`** (`packages/gml2`): types for OGC GML 2.1.2. Types only.
- **`@gml-ts/gml31`** (`packages/gml31`): types for OGC GML 3.1.1. Types only.
- **`@gml-ts/gml32`** (`packages/gml32`): types for OGC GML 3.2.1 (ISO 19136), with the ISO 19139 metadata it imports. Types only.
- **`@gml-ts/parser`** (`packages/parser`): parses and builds GML, choosing the version from the document. It reads features of any application schema by hand (`src/internal/read`, `src/internal/write`) and gives the geometries in them to the generated parsers. Its entry points `@gml-ts/parser/gml2`, `/gml31` and `/gml32` handle one version each.
- **`@gml-ts/geojson`** (`packages/geojson`): converts documents of `@gml-ts/parser`, which is a peer dependency, to GeoJSON and back.

## GML Is Not KML

The design follows [kml-ts](https://github.com/jjwtay/kml-ts). Keep these differences in mind:

- **No Fixed Root Element:** Any global element can be the root, and real files often start with `wfs:FeatureCollection` or an element of their own schema. Do not assume a `<gml>` root.
- **Application Schemas:** Feature types such as `<app:Road>` are defined by each dataset, not by GML. The generated parsers do not know them and would leave them out, so features are read by hand. Code that reads features must never lose content silently: keep it, or tell `onReport`.
- **Namespaces and Versions:** GML 3.2 has the namespace `http://www.opengis.net/gml/3.2`. GML 2 and 3.1 share `http://www.opengis.net/gml`, so the namespace alone does not tell them apart.
- **Axis Order:** The order of coordinates depends on the coordinate reference system and on how `srsName` is written (`EPSG:4326` or `urn:ogc:def:crs:EPSG::4326`). The parser keeps coordinates as written; only conversions such as GeoJSON change the order, and they document how.
- **Size:** The generated parsers of GML 3 are megabytes of source. Keep every module free of side effects so that bundlers can drop what is not used, and never import more than one version's parser into a version-specific entry point.

## Tech Stack & Tooling

- **Language:** TypeScript (strict mode enabled)
- **Linter:** `oxlint`
- **Formatter:** `oxfmt`
- **Test Runner:** Vitest (with type-level tests via `expectTypeOf`)
- **Bundler / Compiler:** `tsc` (per-package `tsconfig.build.json`)
- **Code Generation:** `@xmlez/xsd-codegen` (types from XSD) and `@xmlez/xml-docs` (parsers from types), run by `npm run generate`

## Repository Structure

```text
├── packages/
│   ├── gml2/                 # Types: GML 2.1.2
│   ├── gml31/                # Types: GML 3.1.1
│   ├── gml32/                # Types: GML 3.2.1
│   ├── geojson/              # GML to GeoJSON and back
│   └── parser/               # Parser and builder for all versions
│       ├── src/
│       │   ├── index.ts      # Public API entry point (re-exports only)
│       │   ├── <entry>.ts    # Further entry points of the package (re-exports only)
│       │   ├── generated/    # Written by `npm run generate`; never edited
│       │   ├── internal/     # Internal modules, helpers, and core logic
│       │   └── types.ts      # Shared public TypeScript types and interfaces
│       ├── tests/            # Unit and integration tests mirroring src/
│       ├── package.json
│       └── tsconfig.json
├── .changeset/               # Pending release notes (changesets) and their configuration
├── schemas/                  # Unmodified copies of the XML Schemas, as <host>/<path> of their URL (only those of the OGC; others are downloaded)
├── scripts/                  # Repository tooling: `generate.ts` and its modules, with tests
├── docs/                     # Documentation site (VitePress), deployed to GitHub Pages
├── package.json              # Root workspace configuration & shared devDependencies
├── tsconfig.base.json        # Shared TypeScript compiler settings
└── AGENTS.md
```

- **All Packages in `packages/*`:** Every workspace package must reside inside `packages/*`. Do not place source packages at the repository root.
- **Few, Cohesive Packages:** Keep cohesive modules together inside the package they belong to rather than fragmenting features across new packages unless explicitly requested.
- **Small Files:** Each hand-written file holds a single idea or feature, or a small group of related ones. Split a file that grows beyond that.
- **Generated Code:** Everything under `packages/*/src/generated/` is written by `npm run generate` from `schemas/` and committed. Only schemas with the OGC's copyright are in `schemas/`. Those of ISO 19139, SMIL and the W3C do not say that a copy may be kept: they are downloaded, checked against the hashes pinned in `scripts/generate/downloaded-schemas.ts` and cached in `node_modules/.cache/`. A schema warning stops the generation unless it is in the target's `knownWarnings`. Never edit generated code by hand; change `scripts/generate/` or the schemas and regenerate. `npm run generate:check` fails when it is out of date. Generated modules are exempt from `oxfmt`, `oxlint` and the doc-comment rule.
- **Public Entry Points:** Re-export all public APIs explicitly from each package's `src/index.ts` (generated modules are re-exported whole) and avoid deep relative imports across package boundaries.
- **No Circular Dependencies:** Prevent circular imports both within a package's `src/` and between packages in `packages/*`.

## Strict Test-Driven Development (TDD) Workflow

Every feature, bug fix, or refactor **must** follow the **Red-Green-Refactor** cycle:

1. **Red:** Write a failing test in `packages/<pkg>/tests/` that defines the expected behavior, edge cases, and public type contracts _before_ writing implementation code. Run the test suite to confirm it fails for the right reason.
2. **Green:** Write the minimum TypeScript implementation in `packages/<pkg>/src/` required to make the failing test pass.
3. **Refactor:** Clean up the implementation and tests while keeping all tests passing.

**Rules:**

- Never write production code in `packages/*/src/` without a corresponding failing test first.
- Test behavior through the package's public API surface (`src/index.ts`) whenever possible rather than testing private implementation details.
- Include type-level assertions (`expectTypeOf` or compile-time type tests) for generic or complex public TypeScript types.

## Coding Conventions

- **Strict TypeScript:** Never use `any`, `@ts-ignore`, or `@ts-expect-error` without an explicit, documented justification. Prefer `unknown` and type guards over unsafe type assertions (`as`).
- **Explicit Exports:** Explicitly type all exported functions, classes, and constants so public API contracts remain stable and self-documenting.
- **Immutability:** Prefer `readonly` properties, `as const`, and pure functions where practical.
- **Dependency Hygiene:** Keep shared tooling (`oxlint`, `oxfmt`, TypeScript, test runner) in the root `package.json`, and do not add runtime dependencies to `packages/*/package.json` unless explicitly requested.

## Reviewing xmlez Issues

This project depends on [xmlez](https://github.com/jjwtay/xmlez) (`@xmlez/*`): the code generators and the XML adapters. Every xmlez issue needs our sign-off before its maintainers commit to the work and the changes. Review each one as follows.

**First, find out whether the issue affects us.** Check the generated types and parsers, the scripts in `scripts/generate/`, the packages that import `@xmlez/*`, and what our own users see.

1. **It affects us:** test the suggestion against this library.
   - Confirm that it fixes the problem here: reproduce the problem, apply the suggestion, regenerate where it applies, and run the checks of the [Definition of Done](#definition-of-done-completion-gate).
   - Suggest improvements from the point of view of this library.
2. **It does not affect us:** act as a critical reviewer. Determine whether the plan is sound, safe and helpful, and say why.

**General stance, in both cases:**

- **Options Over Hard Coding:** Prefer an option to hard-coded behavior when possible.
- **No Forced Updates Downstream:** Prefer changes that do not require our downstream users to update their code when possible.

In the review, say which of the two cases it is, what was tested and with what result, and whether we sign off. Do not claim a test that was not run.

**Say who is posting:** Start everything that we post on the xmlez issue board, new issues as well as comments, with this line:

```md
**Posted on behalf of gml-ts.**
```

xmlez and the projects that use it all post from the same GitHub account, so nothing else shows who is speaking.

## Documentation

The documentation site in `docs/` (VitePress) is published to GitHub Pages by `.github/workflows/docs.yml`. Its API reference is generated from the source, so keep the documentation in the code:

- **Doc Comments on Every Export:** Every export of a package's `src/index.ts` must have a TSDoc comment. `npm run docs:api` (run by `docs:build`) fails when one has none.
- **Document Where Helpful:** Describe options and their defaults (`@defaultValue`), parameters (`@param name - text`), return values (`@returns`), errors (`@throws`) and usage (`@example` with a fenced code block). Refer to other exports with `{@link Name}`; the site turns these into links.
- **Package Pages Are READMEs:** `docs/packages/*.md` include each package's `README.md`, so README changes appear on the site. Guides live in `docs/guide/`; update them when behavior or examples change.
- **Generated Pages:** Never edit `docs/api/`; it is rebuilt from the source.

## Code Quality: `oxlint` and `oxfmt`

Code formatting and linting are mandatory quality gates across the entire workspace, enforced by **Oxc** tooling:

- **Formatting (`oxfmt`):** All files across the root and `packages/*` must be formatted with `oxfmt`. Never manually format code in ways that conflict with `oxfmt` output.
- **Linting (`oxlint`):** All code across `packages/*` must pass `oxlint` with zero warnings and zero errors.
- **No Inline Suppressions:** Do not add `// oxlint-disable` or `// eslint-disable` comments to bypass rules. Fix the underlying code issue instead.

## Commands

Run these commands from the repository root:

```bash
# Run all tests across packages/*
npm test

# Run tests in watch mode during TDD
npm run test:watch

# Regenerate the types and parsers from the schemas
npm run generate

# Regenerate one version only
npm run generate -- gml2

# Check that the generated modules are up to date
npm run generate:check

# Lint entire workspace with oxlint
npx oxlint

# Format entire workspace with oxfmt
npx oxfmt

# Check formatting without modifying files
npx oxfmt --check

# Type-check all packages without emitting files
npm run typecheck

# Build all packages in packages/*
npm run build

# Use the built packages in plain Node.js, as CI does in the oldest supported version
npm run smoke

# Preview the documentation site while editing
npm run docs:dev

# Rebuild the documentation site (API reference, then VitePress)
npm run docs:build

# Describe a change for the next release
npm run changeset
```

## Definition of Done (Completion Gate)

Before considering any task complete, verify that all of the following pass cleanly across `packages/*`:

1. `npm run generate:check` reports every generated module up to date.
2. `npx oxfmt --check` passes with no unformatted files.
3. `npx oxlint` passes with 0 errors and 0 warnings.
4. Type-checking (`tsc --noEmit` / `npm run typecheck`) passes with 0 type errors across all packages.
5. `npm test` passes with 100% of new and existing tests green.
6. `npm run build` succeeds cleanly for every package under `packages/*`.
7. All `README.md` files (the root `README.md` and each `packages/*/README.md`) are updated to reflect any changes to packages, public APIs, CLI options, behavior, or examples.
8. The documentation is rebuilt: `npm run docs:build` succeeds (every public export has a doc comment, and there are no dead links), and the guides in `docs/guide/` reflect any changes.
9. A change that affects a published package (its API, behavior or generated output) has a changeset: run `npm run changeset` and commit the file it writes under `.changeset/`.
