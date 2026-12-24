---
"@gml-ts/gml31": minor
"@gml-ts/parser": minor
---

The text of a `gml:GenericMetaData` of GML 3.1.1 stays in its place between the elements, in `content`, as in GML 3.2. The property `value`, which had all of the text and was written before the elements, is gone: read the text from `content`.

All packages use `@xmlez/adapter` 0.14, so use the adapters of `@xmlez` in version 0.14 too.
