---
"@gml-ts/parser": patch
---

An application that only reads GML gets a smaller bundle: `parseGml` and `parseGmlStream` no longer bring the code for writing with them, nor `buildGml` that for reading. With gzip, `parseGml` for all versions is about 40% smaller. What is read and written, the errors, the options and the types stay the same.
