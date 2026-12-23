/** Names and ids that are valid in XML. */

/** `text` with an underscore for each character that a name in XML cannot have there. */
export function xmlName(text: string): string {
  const name = text.replaceAll(/[^\p{L}\p{N}._-]/gu, "_");
  return /^[\p{L}_]/u.test(name) ? name : `_${name}`;
}

/** Gives ids that are valid in XML, and each only once. */
export function idGiver(): (wanted: string) => string {
  const given = new Set<string>();
  return (wanted) => {
    const base = xmlName(wanted);
    let id = base;
    for (let index = 2; given.has(id); index += 1) {
      id = `${base}.${index}`;
    }
    given.add(id);
    return id;
  };
}
