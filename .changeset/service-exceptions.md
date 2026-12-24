---
"@gml-ts/parser": minor
---

`parseGml` throws a `ServiceExceptionError` for the error report of a service, such as an `<ows:ExceptionReport>`, with the code, locator and texts of each exception. Before, it read the report as a feature. The option `serviceExceptions: "feature"` still does.
