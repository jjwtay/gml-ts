# gml-ts

Typed GML for TypeScript: types generated from the GML schemas, and parsers and
builders generated from the types. A sibling of
[kml-ts](https://github.com/jjwtay/kml-ts).

Early work: nothing is published yet.

## Packages

| Package                               | What it is                                    |
| ------------------------------------- | --------------------------------------------- |
| [`@gml-ts/parser`](packages/parser)   | Parses and builds GML as typed objects.       |
| [`@gml-ts/gml32`](packages/gml32)     | Types for OGC GML 3.2.1 (ISO 19136).          |
| [`@gml-ts/gml31`](packages/gml31)     | Types for OGC GML 3.1.1.                      |
| [`@gml-ts/gml2`](packages/gml2)       | Types for OGC GML 2.1.2.                      |
| [`@gml-ts/geojson`](packages/geojson) | GML to GeoJSON and back. Not implemented yet. |

```ts
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { buildPoint, parsePoint } from "@gml-ts/parser/gml32";

const point = parsePoint(xml, fastXmlParserAdapter);
point.pos?.value; // [52.5, 13.4], in the order of the document

const again = buildPoint(point, fastXmlParserAdapter);
```

**Features of an application schema are not read yet.** An element that GML
does not define, such as `<app:Road>` in a `<gml:featureMember>`, is left out
of the result without an error. Pass `onReport` in the options of a parse
function to be told of each one.

## How it is put together

- `schemas/` holds unmodified copies of the OGC's XML Schemas, laid out by their
  URL. The ISO 19139, SMIL and W3C schemas that they import do not say that a
  copy may be kept, so `npm run generate` downloads them.
- `npm run generate` writes the types of each version from its schema with
  [`@xmlez/xsd-codegen`](https://github.com/jjwtay/xmlez), into
  `packages/<version>/src/generated/`, and the parser of each version from
  those types with `@xmlez/xml-docs`, into `packages/parser/src/generated/`.

## Development

```sh
npm install
npm run generate    # types from the schemas, then parsers from the types
npm test            # vitest: runtime and type-level tests
npm run typecheck   # tsc --noEmit for every package and the scripts
npm run lint        # oxlint, zero warnings
npm run format      # oxfmt
npm run build       # tsc -> packages/*/dist
npm run docs:build  # the documentation site, into docs/.vitepress/dist
npm run check       # all of the above, as CI runs them
```

The conventions are in [AGENTS.md](AGENTS.md). Releases are versioned with
[changesets](https://github.com/changesets/changesets); see
[Contributing](docs/guide/contributing.md#releasing).

## License

[MIT](LICENSE). It covers the code of this repository, and not the XML Schemas in
`schemas/`, which keep the terms of the Open Geospatial Consortium.
