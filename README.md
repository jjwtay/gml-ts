<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/public/logo-wordmark-dark.svg">
  <img src="docs/public/logo-wordmark.svg" alt="gml-ts logo: a letter G drawn as an open hexagonal ring around a point" height="96">
</picture>

# gml-ts

Typed GML for TypeScript: types generated from the GML schemas, a parser and
builder for features of any application schema, and GeoJSON both ways. A sibling
of [kml-ts](https://github.com/jjwtay/kml-ts).

**[Documentation](https://jjwtay.github.io/gml-ts/)**:
[getting started](https://jjwtay.github.io/gml-ts/guide/getting-started), the
packages and the [API reference](https://jjwtay.github.io/gml-ts/api/).

Early work: the API can still change before version 1.0.

## Packages

| Package                               | What it is                                                     |
| ------------------------------------- | -------------------------------------------------------------- |
| [`@gml-ts/parser`](packages/parser)   | Parses GML into features with typed geometries, and builds it. |
| [`@gml-ts/geojson`](packages/geojson) | Converts GML to GeoJSON and back.                              |
| [`@gml-ts/gml32`](packages/gml32)     | Types for OGC GML 3.2.1 (ISO 19136).                           |
| [`@gml-ts/gml31`](packages/gml31)     | Types for OGC GML 3.1.1.                                       |
| [`@gml-ts/gml2`](packages/gml2)       | Types for OGC GML 2.1.2.                                       |

```ts
import { toGeoJson } from "@gml-ts/geojson";
import { buildGml, featuresOf, parseGml } from "@gml-ts/parser";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";

const document = parseGml(xml, fastXmlParserAdapter); // GML 2, 3.1 or 3.2
for (const { feature } of featuresOf(document)) {
  console.log(feature.name, feature.id, feature.properties);
}

const geojson = toGeoJson(document); // for web maps
const again = buildGml(document, fastXmlParserAdapter);
```

Files that are not quite valid GML are read too; see
[`@gml-ts/parser`](packages/parser#files-that-are-not-valid-gml).

Files that are too large for the memory can be read in parts, with
[`parseGmlStream`](packages/parser#large-files).

## How it is put together

- `schemas/` holds unmodified copies of the OGC's XML Schemas, laid out by their
  URL. The ISO 19139, SMIL and W3C schemas that they import do not say that a
  copy may be kept, so `npm run generate` downloads them.
- `npm run generate` writes the types of each version from its schema with
  [`@xmlez/xsd-codegen`](https://github.com/jjwtay/xmlez), into
  `packages/<version>/src/generated/`, and the parser of each version from
  those types with `@xmlez/xml-docs`, into `packages/parser/src/generated/`.
- `@gml-ts/parser` adds what the schemas cannot give: the detection of the
  version, and the features, which each dataset defines for itself. It reads them
  by hand and gives the geometries in them to the generated parsers.

## Development

```sh
npm install
npm run generate    # types from the schemas, then parsers from the types
npm test            # vitest: runtime and type-level tests
npm run typecheck   # tsc --noEmit for every package and the scripts
npm run lint        # oxlint, zero warnings
npm run format      # oxfmt
npm run build       # tsc -> packages/*/dist
npm run smoke       # uses the built packages in plain Node.js
npm run docs:build  # the documentation site, into docs/.vitepress/dist
npm run check       # all of the above, as CI runs them
```

The conventions are in [AGENTS.md](AGENTS.md). Releases are versioned with
[changesets](https://github.com/changesets/changesets); see
[Contributing](docs/guide/contributing.md#releasing).

## License

[MIT](LICENSE). It covers the code of this repository, and not the files that
others wrote, which keep their own terms:

- the XML Schemas in `schemas/`, of the Open Geospatial Consortium;
- the GML files of OpenLayers that the tests read, in
  `packages/parser/tests/fixtures/openlayers/`.
