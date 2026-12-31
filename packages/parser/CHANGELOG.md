# @gml-ts/parser

## 0.9.3

### Patch Changes

- 85de204: The index in the path of an error or a report counts the elements with the same name, also inside of geometries where elements of several names can be mixed. The first `gml:pointProperty` after two `gml:pos` is now `/LineString/pointProperty[0]`, and was `/LineString/pointProperty[2]`. What is read and written, the options and the types stay the same.
- @gml-ts/gml2@0.9.3
  - @gml-ts/gml31@0.9.3
  - @gml-ts/gml32@0.9.3

## 0.9.2

### Patch Changes

- b03edfe: `ServiceExceptionError` has the text of an exception that a service writes right in `<ows:Exception>`, without an `<ows:ExceptionText>`. It was lost before.
- @gml-ts/gml2@0.9.2
  - @gml-ts/gml31@0.9.2
  - @gml-ts/gml32@0.9.2

## 0.9.1

### Patch Changes

- 4e6e329: An application that only reads GML gets a smaller bundle: `parseGml` and `parseGmlStream` no longer bring the code for writing with them, nor `buildGml` that for reading. With gzip, `parseGml` for all versions is about 40% smaller. What is read and written, the errors, the options and the types stay the same.
- @gml-ts/gml2@0.9.1
  - @gml-ts/gml31@0.9.1
  - @gml-ts/gml32@0.9.1

## 0.9.0

### Minor Changes

- fe21c19: Geometries are read faster: `parseGml` takes about 10 to 20% less time with `@xmlez/adapter-fast-xml-parser`. Without the time that the adapter needs for the XML it is 15 to 50%, most with large geometries. `@gml-ts/parser` needs `@xmlez/adapter` 0.18 or later, so use the adapters of `@xmlez` in version 0.18 or later. The types, the options and the values read stay the same.

### Patch Changes

- @gml-ts/gml2@0.9.0
  - @gml-ts/gml31@0.9.0
  - @gml-ts/gml32@0.9.0

## 0.8.0

### Minor Changes

- d42586a: All packages use `@xmlez/adapter` 0.17, so use the adapters of `@xmlez` in version 0.17 or later. What is read and written, the errors, the reports and the types stay the same.

### Patch Changes

- 95b0f22: Later 0.x versions of `@xmlez/adapter` are accepted too, so an install with newer adapters of `@xmlez` does not get a second copy of it. With two copies, `error instanceof XmlParseError` is `false` for an error of the adapter.
- Updated dependencies [95b0f22]
  - @gml-ts/gml2@0.8.0
  - @gml-ts/gml31@0.8.0
  - @gml-ts/gml32@0.8.0

## 0.7.0

### Minor Changes

- 9c293a5: `parseGmlStream` reads a source that is too large for the memory in parts, while it arrives. Each part is a document with some of the members of the collection, for `featuresOf`, `toGeoJson` and `buildGml`. The entry points `/gml2`, `/gml31` and `/gml32` have one for their version. `parseGml` stays the same.

### Patch Changes

- @gml-ts/gml2@0.7.0
  - @gml-ts/gml31@0.7.0
  - @gml-ts/gml32@0.7.0

## 0.6.0

### Minor Changes

- 87e59b0: `onReport` is told of the `xsi:type` of an element with `xsi:nil="true"` in GML 3.2, which is not kept. The report has the reason `unknownAttribute`. What is read and written, the errors and the types stay the same.

  All packages use `@xmlez/adapter` 0.16, so use the adapters of `@xmlez` in version 0.16 too. `@xmlez/adapter-fast-xml-parser` 0.16 reads a little faster.

### Patch Changes

- @gml-ts/gml2@0.6.0
  - @gml-ts/gml31@0.6.0
  - @gml-ts/gml32@0.6.0

## 0.5.0

### Minor Changes

- 271ad9c: The parsers are faster and smaller. What they read and write, their errors, their reports and the types stay the same.

  All packages use `@xmlez/adapter` 0.15, so use the adapters of `@xmlez` in version 0.15 too.

### Patch Changes

- @gml-ts/gml2@0.5.0
  - @gml-ts/gml31@0.5.0
  - @gml-ts/gml32@0.5.0

## 0.4.0

### Minor Changes

- 7ae6d21: The text of a `gml:GenericMetaData` of GML 3.1.1 stays in its place between the elements, in `content`, as in GML 3.2. The property `value`, which had all of the text and was written before the elements, is gone: read the text from `content`.

  All packages use `@xmlez/adapter` 0.14, so use the adapters of `@xmlez` in version 0.14 too.

### Patch Changes

- Updated dependencies [7ae6d21]
  - @gml-ts/gml31@0.4.0
  - @gml-ts/gml2@0.4.0
  - @gml-ts/gml32@0.4.0

## 0.3.0

### Minor Changes

- 3627b6a: `parseGml` throws a `ServiceExceptionError` for the error report of a service, such as an `<ows:ExceptionReport>`, with the code, locator and texts of each exception. Before, it read the report as a feature. The option `serviceExceptions: "feature"` still does.

### Patch Changes

- @gml-ts/gml2@0.3.0
  - @gml-ts/gml31@0.3.0
  - @gml-ts/gml32@0.3.0

## 0.2.0

### Minor Changes

- d0694ca: Read the geometries that other schemas define, such as `aixm:ElevatedPoint`.

  - `parseGml` has the option `geometryElements`, which says what geometry of GML such an element stands for. What its schema adds, such as the elevation, is in the new `element` of the property, and `buildGml` writes it again. `featuresOf` also visits the features in it.
  - `toGeoJson` has the option `geometrySearch`. With `"nested"` a feature without a geometry has that of a feature in its properties, such as a time slice of AIXM.
  - `toGeoJson` goes by the `boundedBy` of every feature that a geometry is in, and no longer skips those between the outermost and the innermost.

### Patch Changes

- @gml-ts/gml2@0.2.0
  - @gml-ts/gml31@0.2.0
  - @gml-ts/gml32@0.2.0

## 0.1.0

### Minor Changes

- ed82834: First release: types for GML 2.1.2, 3.1.1 and 3.2.1, `parseGml` and `buildGml` for features of any application schema, and `toGeoJson` and `fromGeoJson`.

### Patch Changes

- Updated dependencies [ed82834]
  - @gml-ts/gml2@0.1.0
  - @gml-ts/gml31@0.1.0
  - @gml-ts/gml32@0.1.0
