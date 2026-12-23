# @gml-ts/parser

Parses and builds GML 2.1.2, 3.1.1 and 3.2.1 as typed objects.

```sh
npm install @gml-ts/parser @xmlez/adapter-fast-xml-parser
```

```ts
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { buildPoint, parsePoint } from "@gml-ts/parser/gml32";

const point = parsePoint(xml, fastXmlParserAdapter);
point.pos?.value; // [52.5, 13.4], in the order of the document

const again = buildPoint(point, fastXmlParserAdapter);
```

## Entry points

Each version has its own, with a `parseX` and a `buildX` function for every
global element `X` of that version:

| Entry point            | Version   | Types                       |
| ---------------------- | --------- | --------------------------- |
| `@gml-ts/parser/gml2`  | GML 2.1.2 | [`@gml-ts/gml2`](../gml2)   |
| `@gml-ts/parser/gml31` | GML 3.1.1 | [`@gml-ts/gml31`](../gml31) |
| `@gml-ts/parser/gml32` | GML 3.2.1 | [`@gml-ts/gml32`](../gml32) |

The parsers of GML 3 are large. Import the functions you use by name, so that a
bundler can leave out the rest. The main entry point has only the type
`GmlVersion` so far.

## Not there yet

- **Features of an application schema are not read yet.** An element that GML
  does not define, such as `<app:Road>` in a `<gml:featureMember>`, is left out
  of the result without an error. Pass `onReport` in the options of a parse
  function to be told of each one.
- The version of a document is not detected: choose the entry point.
