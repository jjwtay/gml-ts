---
layout: home

hero:
  name: gml-ts
  text: Typed GML for TypeScript
  tagline: Types generated from the GML schemas, a parser for features of any schema, and GeoJSON both ways.
  image:
    src: /logo.svg
    alt: A letter G drawn as an open hexagonal ring around a point
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: GML versions
      link: /guide/versions
    - theme: alt
      text: View on GitHub
      link: https://github.com/jjwtay/gml-ts

features:
  - title: Parse and build
    details: parseGml reads GML 2, 3.1 and 3.2 and tells you which. It gives the features of any application schema, with typed geometries. buildGml writes them back.
    link: /packages/parser
    linkText: "@gml-ts/parser"
  - title: GeoJSON, both ways
    details: toGeoJson converts a parsed document for web maps, with the axes in the right order. fromGeoJson goes the other way.
    link: /packages/geojson
    linkText: "@gml-ts/geojson"
  - title: GML 3.2
    details: Types for GML 3.2.1 (ISO 19136), with the ISO 19139 metadata it imports.
    link: /packages/gml32
    linkText: "@gml-ts/gml32"
  - title: GML 3.1
    details: Types for GML 3.1.1.
    link: /packages/gml31
    linkText: "@gml-ts/gml31"
  - title: GML 2
    details: Types for GML 2.1.2.
    link: /packages/gml2
    linkText: "@gml-ts/gml2"
---
