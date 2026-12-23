/** The rings of polygons. */
import type { Position } from "geojson";

/** How many positions a closed ring has at least. */
export const MIN_RING = 4;

/** `ring` with its first position again at the end, unless it is there already. */
export function closed(ring: readonly Position[]): Position[] {
  const [first] = ring;
  const last = ring.at(-1);
  const isClosed =
    first === undefined ||
    (first.length === last?.length && first.every((value, index) => value === last[index]));
  return isClosed ? [...ring] : [...ring, first];
}

/** Whether a closed ring goes counterclockwise, seen from above. */
export function counterclockwise(ring: readonly Position[]): boolean {
  let doubleArea = 0;
  for (const [index, [x = 0, y = 0]] of ring.entries()) {
    const [nextX = x, nextY = y] = ring[index + 1] ?? [];
    doubleArea += x * nextY - nextX * y;
  }
  return doubleArea >= 0;
}
