---
"@gml-ts/parser": minor
---

`onReport` is told of the `xsi:type` of an element with `xsi:nil="true"` in GML 3.2, which is not kept. The report has the reason `unknownAttribute`. What is read and written, the errors and the types stay the same.

All packages use `@xmlez/adapter` 0.16, so use the adapters of `@xmlez` in version 0.16 too. `@xmlez/adapter-fast-xml-parser` 0.16 reads a little faster.
