---
"@gml-ts/gml2": patch
"@gml-ts/gml31": patch
"@gml-ts/gml32": patch
"@gml-ts/parser": patch
"@gml-ts/geojson": patch
---

Later 0.x versions of `@xmlez/adapter` are accepted too, so an install with newer adapters of `@xmlez` does not get a second copy of it. With two copies, `error instanceof XmlParseError` is `false` for an error of the adapter.
