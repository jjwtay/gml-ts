# Getting started

```sh
npm install @gml-ts/parser @gml-ts/geojson @xmlez/adapter-fast-xml-parser
```

```ts
import { toGeoJson } from "@gml-ts/geojson";
import { buildGml, featuresOf, parseGml } from "@gml-ts/parser";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";

const document = parseGml(xml, fastXmlParserAdapter); // GML 2, 3.1 or 3.2
for (const { feature } of featuresOf(document)) {
  console.log(feature.name, feature.id, feature.properties);
}

const geojson = toGeoJson(document); // for web maps
const again = buildGml(document, fastXmlParserAdapter);
```

- In a web page or a web worker, `fastXmlParserAdapter` can fail with
  `Buffer is not defined`. See [in browsers](/packages/parser#in-browsers).
- The features are those of the document, whatever its schema. See
  [the document](/packages/parser#the-document) for what a property can be.
- GeoJSON needs longitudes and latitudes. For files in another reference system
  see [coordinates](/packages/geojson#coordinates).
- For a file that does not parse see
  [files that are not valid GML](/packages/parser#files-that-are-not-valid-gml).
- A file that is too large for the memory can be read in parts; see
  [large files](/packages/parser#large-files).
- When a Web Feature Service answers with an error, `parseGml` throws it; see
  [errors of a service](/packages/parser#errors-of-a-service).
