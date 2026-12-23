# Introduction

gml-ts is a set of TypeScript packages for GML, the Geography Markup Language of
the OGC.

| Package                                | What it is                                                     |
| -------------------------------------- | -------------------------------------------------------------- |
| [`@gml-ts/parser`](/packages/parser)   | Parses GML into features with typed geometries, and builds it. |
| [`@gml-ts/geojson`](/packages/geojson) | Converts GML to GeoJSON and back.                              |
| [`@gml-ts/gml32`](/packages/gml32)     | Types for OGC GML 3.2.1 (ISO 19136).                           |
| [`@gml-ts/gml31`](/packages/gml31)     | Types for OGC GML 3.1.1.                                       |
| [`@gml-ts/gml2`](/packages/gml2)       | Types for OGC GML 2.1.2.                                       |

The types are generated from the published XML Schemas with
[`@xmlez/xsd-codegen`](https://jjwtay.github.io/xmlez/packages/xsd-codegen), and
the parsers from the types with
[`@xmlez/xml-docs`](https://jjwtay.github.io/xmlez/packages/xml-docs).

What `@gml-ts/parser` adds by hand is the choice between the versions and the
features, which each dataset defines in a schema of its own.

Next: [Getting started](/guide/getting-started).
