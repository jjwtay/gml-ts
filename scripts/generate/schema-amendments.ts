/**
 * Changes made to a schema before types are generated from it, where the
 * schema is narrower than real files.
 */

/** One replacement in the text of a schema. */
interface Amendment {
  readonly find: string;
  readonly replacement: string;
  /** How often `find` has to be in the schema. */
  readonly count: number;
}

/** The amendments of each schema, by its URL. */
const AMENDMENTS: Readonly<Record<string, readonly Amendment[]>> = {
  "http://schemas.opengis.net/gml/2.1.2/geometry.xsd": [
    {
      // Required of collections of geometries only. Many programs leave it out
      // there too, where the geometries or the features have it already.
      find: '<attribute name="srsName" type="anyURI" use="required"/>',
      replacement: '<attribute name="srsName" type="anyURI" use="optional"/>',
      count: 4,
    },
  ],
};

/** The text `schema` of the schema at the URL `location`, with its amendments. */
export function amendedSchema(location: string, schema: string): string {
  return (AMENDMENTS[location] ?? []).reduce((text, { find, replacement, count }) => {
    const found = text.split(find).length - 1;
    if (found !== count) {
      throw new Error(`${location}: expected ${count} of what is amended, found ${found}`);
    }
    return text.replaceAll(find, () => replacement);
  }, schema);
}
