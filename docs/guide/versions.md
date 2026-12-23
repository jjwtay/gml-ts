# GML versions

| Version   | Namespace                        | Package                            |
| --------- | -------------------------------- | ---------------------------------- |
| GML 2.1.2 | `http://www.opengis.net/gml`     | [`@gml-ts/gml2`](/packages/gml2)   |
| GML 3.1.1 | `http://www.opengis.net/gml`     | [`@gml-ts/gml31`](/packages/gml31) |
| GML 3.2.1 | `http://www.opengis.net/gml/3.2` | [`@gml-ts/gml32`](/packages/gml32) |

GML 2 and 3.1 have the same namespace, so it does not tell them apart. The
`xsi:schemaLocation` of a document often does. The parser does not detect the
version yet: choose the [entry point](/packages/parser#entry-points).

## Where the types come from

| Schema    | Source                                              |
| --------- | --------------------------------------------------- |
| GML 2.1.2 | `http://schemas.opengis.net/gml/2.1.2/gml.xsd`      |
| GML 3.1.1 | `http://schemas.opengis.net/gml/3.1.1/base/gml.xsd` |
| GML 3.2.1 | `http://schemas.opengis.net/gml/3.2.1/gml.xsd`      |

One thing is not kept: text between the elements of a `gml:GenericMetaData` in
GML 3.
