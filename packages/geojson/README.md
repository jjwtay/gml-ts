# @gml-ts/geojson

Converts GML to GeoJSON and GeoJSON to GML, for GML 2.1.2, 3.1.1 and 3.2.1.

```sh
npm install @gml-ts/geojson @gml-ts/parser @xmlez/adapter-fast-xml-parser
```

`@gml-ts/parser` is a peer dependency: it reads the GML, and this package
converts what it gives.

```ts
import { fromGeoJson, toGeoJson } from "@gml-ts/geojson";
import { buildGml, parseGml } from "@gml-ts/parser";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";

const geojson = toGeoJson(parseGml(xml, fastXmlParserAdapter));

const again = buildGml(fromGeoJson(geojson), fastXmlParserAdapter); // GML 3.2
```

## GML to GeoJSON

### Coordinates

GeoJSON has the longitude first, in WGS 84. GML can have any reference system.

- **The order** goes by how the `srsName` is written.
  `urn:ogc:def:crs:EPSG::4326` has the latitude first and is turned around, and
  `EPSG:4326` has the longitude first. The order of the systems in common use
  is known. For any other it is an error, until you set `axisOrder` to `"xy"` or
  `"yx"`. Some programs get the order wrong: set `axisOrder` for their files too.
- **A geometry without a `srsName`** has that of the `boundedBy` of its feature or
  collection, or of the option `srsName`.
- **Two or three numbers**: a `<gml:posList>` goes by its `srsDimension` or that of
  its geometry, then by a reference system that has a height, and otherwise by the
  `boundedBy` in the same reference system.
- **Other reference systems** need a function, since this package has no library
  for them. It gets the easting first:

```ts
import proj4 from "proj4";

proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +units=m +no_defs");

toGeoJson(document, {
  reproject: (position) => proj4("EPSG:25832", "WGS84", [...position]),
});
```

Without it such a geometry is an error, and not a point in the wrong place. With
`reproject: false` the coordinates stay as they are.

### Properties

```ts
toGeoJson(document).features[0].properties;
// { "@type": "Road", name: "Main Street", lanes: "2" }
```

- **Values are text**, since their types are only in the schema of the features.
  `values: "detect"` makes numbers and booleans of what looks like them, and a
  function as `values` decides for itself. It also gets the attributes, such as
  `uom`, which are left out otherwise.
- **`@type`** has the name of the feature element. `typeName` renames it, or leaves
  it out with `false`.
- **A property that repeats** is a list, one with `xsi:nil` is `null`, and one with
  elements or another feature in it is an object.
- **The geometry** is the first of the feature. `geometry: "centre"` takes the
  property with that name. The others stay in the properties, as GeoJSON.

### Geometries

| GML                                                  | GeoJSON                     |
| ---------------------------------------------------- | --------------------------- |
| `Point`, `MultiPoint`                                | the same                    |
| `LineString`, `Curve`, `CompositeCurve`, `Ring`      | `LineString`                |
| `MultiCurve`, `MultiLineString`                      | `MultiLineString`           |
| `Polygon`, `Surface`, `Tin`, `PolyhedralSurface`     | `Polygon` or `MultiPolygon` |
| `MultiSurface`, `CompositeSurface`, `Solid`, `Shell` | `MultiPolygon`              |
| `MultiGeometry`                                      | `GeometryCollection`        |

Arcs and circles become lines, `arcSegments` for a whole circle. Links to other
geometries of the document, such as `xlink:href="#surface1"`, are followed.
Splines, arcs given by a bulge, grids and topology have nothing in GeoJSON and are
an error.

An arc or circle given by its center and a radius, as in airspaces, has its points
at that distance on the ground, on the ellipsoid of WGS 84:

- **The reference system** has to be WGS 84 or one close to it. In any other, such as
  a projected one, these arcs are an error, also with `reproject`.
- **The angles** begin at the first axis and grow towards the second: clockwise from
  the north with the latitude first, and counterclockwise from the east with the
  longitude first. With a start angle larger than the end angle the arc goes the
  other way.
- **The units** can be `m`, `km`, `ft`, `mi` and `nm`, `[ft_i]`, `[mi_i]` and `[nmi_i]`,
  and `deg` and `rad` for the angles. `nm` is the nautical mile.
- **Published arcs** often do not end exactly where the next line begins. Both
  positions are kept, with a short line between them.

### Geometries of other schemas

A geometry such as `<aixm:ElevatedPoint>` is converted when the option
`geometryElements` of `parseGml` says what it stands for. See
[the parser](../parser#geometries-of-other-schemas).

AIXM has its geometries not in the feature but in a time slice in it.
`geometrySearch: "nested"` looks there too:

```ts
toGeoJson(parseGml(xml, adapter, { geometryElements }), { geometrySearch: "nested" });
```

It takes the first in the document, whatever time it is for. What the schema adds,
such as the elevation, stays in the properties: `{ location: { elevation: "18" } }`.
A geometry that is itself in the properties is then the `geometry` of such an object.

### Errors

A geometry that cannot be converted throws a `CoordinatesError`. To leave it out
and go on:

```ts
toGeoJson(document, {
  errors: "report",
  onReport: ({ feature, error }) => console.warn(feature?.id, error.message),
});
```

## GeoJSON to GML

```ts
const document = fromGeoJson(geojson, {
  version: "3.1", // "2", "3.1" or "3.2", the default
  name: "Road", // where a feature has no "@type"
  namespace: "http://example.com/app",
  prefix: "app",
});
```

- The coordinates are written as `urn:ogc:def:crs:EPSG::4326`, latitude first, or
  as `EPSG:4326` in GML 2. `srsName` changes that, with `reproject` for a system
  with other coordinates, and `axisOrder` for one whose order is not known.
- GML 3.2 needs an id for every object. Features keep theirs where it is valid in
  XML; `7` becomes `_7`.
- Characters that a name in XML cannot have become `_`.
- Numbers and booleans are written as text, so `toGeoJson` gives text back.
- No schema is written for the features.
