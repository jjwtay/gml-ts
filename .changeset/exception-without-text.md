---
"@gml-ts/parser": patch
---

`ServiceExceptionError` has the text of an exception that a service writes right in `<ows:Exception>`, without an `<ows:ExceptionText>`. It was lost before.
