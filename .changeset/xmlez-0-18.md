---
"@gml-ts/parser": minor
---

Geometries are read faster: `parseGml` takes about 10 to 20% less time with `@xmlez/adapter-fast-xml-parser`. Without the time that the adapter needs for the XML it is 15 to 50%, most with large geometries. `@gml-ts/parser` needs `@xmlez/adapter` 0.18 or later, so use the adapters of `@xmlez` in version 0.18 or later. The types, the options and the values read stay the same.
