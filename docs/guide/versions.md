# GML versions

| Version   | Namespace                        | Package                            |
| --------- | -------------------------------- | ---------------------------------- |
| GML 2.1.2 | `http://www.opengis.net/gml`     | [`@gml-ts/gml2`](/packages/gml2)   |
| GML 3.1.1 | `http://www.opengis.net/gml`     | [`@gml-ts/gml31`](/packages/gml31) |
| GML 3.2.1 | `http://www.opengis.net/gml/3.2` | [`@gml-ts/gml32`](/packages/gml32) |

## How the version is detected

`parseGml` and `detectGmlVersion` of [`@gml-ts/parser`](/packages/parser) look, in
this order, for:

1. the namespace of GML 3.2 or of WFS 2.0: GML 3.2;
2. an element that only GML 2 has, `<gml:Box>`, or that only GML 3.1 has, such as
   `<gml:pos>`, `<gml:exterior>` or a `gml:id`: the first one decides;
3. the version in the `xsi:schemaLocation` of the root element;
4. an element that GML 3.1 deprecates, such as `<gml:coordinates>`: GML 2;
5. otherwise GML 3.1, or 3.2 for a document without any GML.

GML 3.1 still allows the elements of the fourth step. Such a document is read as
GML 2, with the same content. The option `version` of `parseGml` overrides all of
this, and reads the namespace of one version as that of another.

## Where the types come from

| Schema    | Source                                              |
| --------- | --------------------------------------------------- |
| GML 2.1.2 | `http://schemas.opengis.net/gml/2.1.2/gml.xsd`      |
| GML 3.1.1 | `http://schemas.opengis.net/gml/3.1.1/base/gml.xsd` |
| GML 3.2.1 | `http://schemas.opengis.net/gml/3.2.1/gml.xsd`      |

These differ from them:

- The `srsName` of `MultiPoint` and the other collections is optional in GML 2.
  The schema requires it, and many files do not have it.
- A `gml:GenericMetaData` can have text between its elements. In GML 3.2 it is
  kept in its place, in `content`. In GML 3.1 all of the text is in `value`, and
  is written before the elements.
