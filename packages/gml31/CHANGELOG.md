# @gml-ts/gml31

## 0.7.0

No changes in this release.

## 0.6.0

No changes in this release.

## 0.5.0

No changes in this release.

## 0.4.0

### Minor Changes

- 7ae6d21: The text of a `gml:GenericMetaData` of GML 3.1.1 stays in its place between the elements, in `content`, as in GML 3.2. The property `value`, which had all of the text and was written before the elements, is gone: read the text from `content`.

  All packages use `@xmlez/adapter` 0.14, so use the adapters of `@xmlez` in version 0.14 too.

## 0.3.0

No changes in this release.

## 0.2.0

No changes in this release.

## 0.1.0

### Minor Changes

- ed82834: First release: types for GML 2.1.2, 3.1.1 and 3.2.1, `parseGml` and `buildGml` for features of any application schema, and `toGeoJson` and `fromGeoJson`.
