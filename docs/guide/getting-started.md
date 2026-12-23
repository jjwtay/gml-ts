# Getting started

Nothing is published to npm yet. Once it is:

```sh
npm install @gml-ts/parser @xmlez/adapter-fast-xml-parser
```

Import from the entry point of the version you read:

```ts
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { buildPoint, parsePoint } from "@gml-ts/parser/gml32";

const point = parsePoint(xml, fastXmlParserAdapter);
point.pos?.value; // [52.5, 13.4], in the order of the document

const again = buildPoint(point, fastXmlParserAdapter);
```

**Features of an application schema are not read yet.** An element that GML
does not define, such as `<app:Road>` in a `<gml:featureMember>`, is left out
of the result without an error. Pass `onReport` in the options of a parse
function to be told of each one.

See [GML versions](/guide/versions) to choose the entry point.
