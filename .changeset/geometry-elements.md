---
"@gml-ts/parser": minor
"@gml-ts/geojson": minor
---

Read the geometries that other schemas define, such as `aixm:ElevatedPoint`.

- `parseGml` has the option `geometryElements`, which says what geometry of GML such an element stands for. What its schema adds, such as the elevation, is in the new `element` of the property, and `buildGml` writes it again. `featuresOf` also visits the features in it.
- `toGeoJson` has the option `geometrySearch`. With `"nested"` a feature without a geometry has that of a feature in its properties, such as a time slice of AIXM.
- `toGeoJson` goes by the `boundedBy` of every feature that a geometry is in, and no longer skips those between the outermost and the innermost.
