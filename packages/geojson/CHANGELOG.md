# @gml-ts/geojson

## 0.9.3

### Patch Changes

- Updated dependencies [85de204]
  - @gml-ts/parser@0.9.3

## 0.9.2

### Patch Changes

- Updated dependencies [b03edfe]
  - @gml-ts/parser@0.9.2

## 0.9.1

### Patch Changes

- Updated dependencies [4e6e329]
  - @gml-ts/parser@0.9.1

## 0.9.0

### Patch Changes

- Updated dependencies [fe21c19]
  - @gml-ts/parser@0.9.0

## 0.8.0

### Patch Changes

- 95b0f22: Later 0.x versions of `@xmlez/adapter` are accepted too, so an install with newer adapters of `@xmlez` does not get a second copy of it. With two copies, `error instanceof XmlParseError` is `false` for an error of the adapter.
- Updated dependencies [d42586a]
- Updated dependencies [95b0f22]
  - @gml-ts/parser@0.8.0

## 0.7.0

### Patch Changes

- Updated dependencies [9c293a5]
  - @gml-ts/parser@0.7.0

## 0.6.0

### Patch Changes

- Updated dependencies [87e59b0]
  - @gml-ts/parser@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [271ad9c]
  - @gml-ts/parser@0.5.0

## 0.4.0

### Patch Changes

- Updated dependencies [7ae6d21]
  - @gml-ts/parser@0.4.0

## 0.3.0

### Minor Changes

- 7497d21: `toGeoJson` converts arcs and circles given by their center and a radius, `ArcByCenterPoint` and `CircleByCenterPoint`, in WGS 84 and the systems close to it. The points are at the radius on the ground. In other reference systems they are still an error.

### Patch Changes

- 6abf960: `toGeoJson` is faster: it reads the name of each reference system once for a document, and not for every position.
- Updated dependencies [3627b6a]
  - @gml-ts/parser@0.3.0

## 0.2.0

### Minor Changes

- d0694ca: Read the geometries that other schemas define, such as `aixm:ElevatedPoint`.

  - `parseGml` has the option `geometryElements`, which says what geometry of GML such an element stands for. What its schema adds, such as the elevation, is in the new `element` of the property, and `buildGml` writes it again. `featuresOf` also visits the features in it.
  - `toGeoJson` has the option `geometrySearch`. With `"nested"` a feature without a geometry has that of a feature in its properties, such as a time slice of AIXM.
  - `toGeoJson` goes by the `boundedBy` of every feature that a geometry is in, and no longer skips those between the outermost and the innermost.

### Patch Changes

- Updated dependencies [d0694ca]
  - @gml-ts/parser@0.2.0

## 0.1.0

### Minor Changes

- ed82834: First release: types for GML 2.1.2, 3.1.1 and 3.2.1, `parseGml` and `buildGml` for features of any application schema, and `toGeoJson` and `fromGeoJson`.

### Patch Changes

- Updated dependencies [ed82834]
  - @gml-ts/parser@0.1.0
