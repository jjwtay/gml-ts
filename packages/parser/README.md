# @gml-ts/parser

Parses and builds GML 2.1.2, 3.1.1 and 3.2.1: features of any application
schema, with typed geometries.

```sh
npm install @gml-ts/parser @xmlez/adapter-fast-xml-parser
```

```ts
import { buildGml, featuresOf, parseGml } from "@gml-ts/parser";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";

const document = parseGml(xml, fastXmlParserAdapter);
document.version; // "2", "3.1" or "3.2"

for (const { feature } of featuresOf(document)) {
  feature.name; // "Road"
  feature.id; // "r1"
  feature.properties; // [{ kind: "text", name: "lanes", text: "2", ... }, ...]
}

const again = buildGml(document, fastXmlParserAdapter);
```

To get GeoJSON, give the document to [`@gml-ts/geojson`](../geojson).

The adapters throw the `XmlParseError` of `@xmlez/adapter` for text that is not XML.
If you stay on an older version of an adapter, install `@xmlez/adapter` in the
same version too. Otherwise there can be two copies of it, and
`error instanceof XmlParseError` is `false`.

### In browsers

In a web page use `domParserAdapter` of `@xmlez/adapter-domparser`, which uses
the XML parser of the browser.

`@xmlez/adapter-fast-xml-parser` can fail to load in a browser for now, with
`Buffer is not defined`. The cause is one of its dependencies,
`detailed-xml-validator` 2.2.0, and whether it fails depends on the bundler. Web
workers have no `DOMParser`, so they need this adapter. To use it there, or in a
web page, add an override to the `package.json` of your app, and install again:

```json
{
  "overrides": { "detailed-xml-validator": "2.1.0" }
}
```

This is for npm. For pnpm and Yarn see
[the README of the adapter](https://www.npmjs.com/package/@xmlez/adapter-fast-xml-parser).
Remove the override once
[the crash is fixed](https://github.com/jjwtay/xmlez/issues/29).

## The document

`document.content` is what the root element is. Compare `kind`:

| `kind`                | What it is                                                                          |
| --------------------- | ----------------------------------------------------------------------------------- |
| `"FeatureCollection"` | An element with members, such as `<wfs:FeatureCollection>` or a CityGML `CityModel` |
| `"Feature"`           | Any other element                                                                   |
| `"Geometry"`          | A geometry, such as the `<gml:Point>` that a database gives                         |

GML does not define features: each dataset has a schema of its own. The parser
does not read that schema. It keeps the properties of a feature in their order,
each as what is in it:

| `kind`       | What it has                                                                          |
| ------------ | ------------------------------------------------------------------------------------ |
| `"text"`     | `text`, as written. The type of the value is only in the schema.                     |
| `"geometry"` | `geometry`, typed by the package of the version, such as [`@gml-ts/gml32`](../gml32) |
| `"features"` | `features`: elements that are not of GML and have an id, or a geometry in a property |
| `"xml"`      | `content`: anything else, as XML nodes                                               |

Attributes such as `uom` are in `attributes`.

```ts
for (const property of feature.properties) {
  if (property.kind === "geometry" && property.geometry.kind === "Point") {
    property.geometry.pos?.value; // [52.5, 13.4], in the order of the document
  }
}
```

## Geometries of other schemas

Some schemas have geometries of their own. AIXM, for aviation, has an
`<aixm:ElevatedPoint>`: a `<gml:Point>` with an elevation. `geometryElements` says
what such an element stands for:

```ts
const AIXM = "http://www.aixm.aero/schema/5.1.1";

const document = parseGml(xml, fastXmlParserAdapter, {
  geometryElements: {
    [`{${AIXM}}Point`]: "Point",
    [`{${AIXM}}ElevatedPoint`]: "Point",
    [`{${AIXM}}Curve`]: "Curve",
    [`{${AIXM}}ElevatedCurve`]: "Curve",
    [`{${AIXM}}Surface`]: "Surface",
    [`{${AIXM}}ElevatedSurface`]: "Surface",
  },
});
```

The property then has the `geometry`, and in `element` the name of the element with
what its schema adds, such as the elevation. `buildGml` writes both again.

Inside of another geometry, such as an `<aixm:Curve>` in the ring of a surface, the
element is read as that of GML and written as such. `onReport` is told of it, and
of anything that its schema adds there, which is left out.

## Versions

`parseGml` reads a document as the version that `detectGmlVersion` gives; the
option `version` sets it. See
[GML versions](https://jjwtay.github.io/gml-ts/guide/versions) for the rule.

When the version is known, the entry point of that version leaves the code for
the others out of a bundle:

| Entry point            | Version   | Types                       |
| ---------------------- | --------- | --------------------------- |
| `@gml-ts/parser/gml2`  | GML 2.1.2 | [`@gml-ts/gml2`](../gml2)   |
| `@gml-ts/parser/gml31` | GML 3.1.1 | [`@gml-ts/gml31`](../gml31) |
| `@gml-ts/parser/gml32` | GML 3.2.1 | [`@gml-ts/gml32`](../gml32) |

Each has `parseGml` and `buildGml` for its version, and a `parseX` and `buildX`
for every global element `X` of GML, such as `parsePoint` or
`parseDictionary`.

In every entry point, reading and writing are apart too: an application that uses only
`parseGml` does not get the code of `buildGml` in its bundle.

## Files that are not valid GML

By default small differences are forgiven: an undeclared `gml` prefix, `TRUE` for
a boolean, a number without a value. Pass `{ read: strictReadOptions }` to turn
that off, or change one of the `defaultReadOptions`.

A geometry that cannot be read throws an `XmlDataError` with its path. To read the
rest of the document all the same:

```ts
const document = parseGml(xml, fastXmlParserAdapter, {
  errors: "report",
  onReport: ({ path, message }) => console.warn(`${path}: ${message}`),
});
```

`onReport` also works without `errors`. It is told of everything in the document
that is not in the result.

## Large files

`parseGml` needs the whole document in memory. `parseGmlStream` reads one of any size
in parts while it arrives, from the `body` of a `fetch`, a stream of Node.js, or
chunks of text or bytes:

```ts
import { toGeoJson } from "@gml-ts/geojson";
import { parseGmlStream } from "@gml-ts/parser";

const response = await fetch("https://example.com/roads.gml");
for await (const document of parseGmlStream(response.body ?? [], fastXmlParserAdapter)) {
  save(toGeoJson(document).features);
}
```

Each document is the collection with some of its members, and works like one of
`parseGml`. It takes the same options, and two of its own: `batchSize`, how many
characters of members a document has (65,536), and `maxDocumentSize`, a limit
for sources that you do not trust. The entry point of each version has it too.

- **Before the first member:** what the collection has there, such as its
  `boundedBy`, is in every document, and read again for each. What comes later is
  in one document. A `numberReturned` is that of the whole collection.
- **Late bounds:** the members before a `boundedBy` are given out without it, and so
  without its `srsName`. `onReport` is told, with the reason `"lateBounds"`.
- **Links** to a geometry in another document cannot be followed. `toGeoJson` treats
  them as any link to a geometry that is not there.
- **Version:** that of the first document. When a later one shows that it is
  another, that is an error, and the option `version` settles it.
- **Errors** come after the documents before them.
- **What is not cut:** a member, and a source that is a feature or a geometry. When
  the members are in an element of an application schema, such as
  `cityObjectMember`, the first `batchSize` characters need one with a feature in it.

## Errors of a service

A Web Feature Service that cannot answer sends a report of what went wrong, often
with the HTTP status 200. `parseGml` throws a `ServiceExceptionError` for it:

```ts
import { parseGml, ServiceExceptionError } from "@gml-ts/parser";

try {
  parseGml(xml, fastXmlParserAdapter);
} catch (error) {
  if (error instanceof ServiceExceptionError) {
    error.exceptions; // [{ code: "InvalidParameterValue", locator: "typeNames", texts: ["..."] }]
  }
}
```

It knows the `<ows:ExceptionReport>` of WFS 1.1 and later and the
`<ServiceExceptionReport>` of WFS 1.0. `{ serviceExceptions: "feature" }` reads them
as a feature.

## Coordinates

The numbers stay as they are in the document. `parseCoordinates` reads the text of
a `<gml:coordinates>`, `parsePosList` groups the numbers of a `<gml:posList>`,
and `parseSrsName` tells which coordinate is first. It knows the reference systems
in common use. For any other the `axisOrder` is `undefined`. A name of a horizontal and a
vertical system together, such as `urn:ogc:def:crs,crs:EPSG::25832,crs:EPSG::5783`,
goes by the horizontal one.

## Round trips

`buildGml(parseGml(xml))` has the same elements, attributes and text, with these
differences:

- White space, comments and prefixes are not kept. `document.namespaces` has the
  prefixes of the features.
- A collection of WFS 2.0 has its bounds in `<wfs:boundedBy>`, as its schema says,
  also when it had `<gml:boundedBy>`.
- The `fid` of a feature is written as `gml:id` in GML 3.
- What `onReport` was told of is not there.
- An `xsi:schemaLocation` on a document that is one geometry is not kept.
- References in a collection with `<gml:featureMembers>` come first.

## What is not read

- Geometries that other schemas add, unless `geometryElements` has them. They are
  kept as features or XML.
- Collections whose members are in an element of another name than
  `featureMember`, `featureMembers`, `member`, `cityObjectMember` or
  `hasMember`. The whole element is kept as a property.
- What `xlink:href` links to. A member that is only a link is a
  `"FeatureReference"`.
