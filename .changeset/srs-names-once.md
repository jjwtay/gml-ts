---
"@gml-ts/geojson": patch
---

`toGeoJson` is faster: it reads the name of each reference system once for a document, and not for every position.
