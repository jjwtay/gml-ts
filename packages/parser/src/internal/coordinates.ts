/** The numbers of positions. */

/**
 * The numbers of a position, in the order of the document. Which of them is the
 * longitude depends on the coordinate reference system; see {@link parseSrsName}.
 */
export type Position = readonly number[];

/** A `<gml:coordinates>` element, with the characters that separate its numbers. */
export interface CoordinatesText {
  readonly value: string;
  /** The decimal point. @defaultValue `"."` */
  readonly decimal?: string;
  /** What is between the numbers of a position. @defaultValue `","` */
  readonly cs?: string;
  /** What is between positions. @defaultValue `" "` */
  readonly ts?: string;
}

/** Thrown for coordinates that are not positions of finite numbers. */
export class CoordinatesError extends Error {
  override readonly name: string = "CoordinatesError";
}

const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

const isSpace = (separator: string): boolean => separator.trim() === "";

/** The parts of `text` between `separator`, which can be white space of any length. */
function split(text: string, separator: string): string[] {
  return isSpace(separator) ? text.trim().split(/\s+/) : text.split(separator);
}

/**
 * Reads the text of a `<gml:coordinates>`, which GML 2 has and GML 3 deprecates.
 *
 * @param coordinates - The parsed element. Its `decimal`, `cs` and `ts` are followed.
 * @returns The positions. Empty when there are no coordinates.
 * @throws {@link CoordinatesError} When a position is not two or more numbers.
 *
 * @example
 * ```ts
 * parseCoordinates({ value: "1,2 3,4" }); // [[1, 2], [3, 4]]
 * ```
 */
export function parseCoordinates(coordinates: CoordinatesText | undefined): Position[] {
  const { value = "", decimal = ".", cs = ",", ts = " " } = coordinates ?? {};
  let text = value.trim();
  if (text === "") {
    return [];
  }
  if (isSpace(ts) && !isSpace(cs)) {
    // Spaces beside the separator are not valid, but real files have them.
    text = split(text, cs)
      .map((part) => part.trim())
      .join(cs);
  }
  return split(text, ts)
    .filter((tuple) => tuple.trim() !== "")
    .map((tuple) => {
      const numbers = split(tuple, cs).map((part) => {
        const number = part.trim().replace(decimal, ".");
        return NUMBER.test(number) ? Number(number) : Number.NaN;
      });
      return checked(numbers, `"${tuple}"`);
    });
}

function checked(numbers: readonly number[], text: string): Position {
  if (numbers.length < 2 || !numbers.every(Number.isFinite)) {
    throw new CoordinatesError(`expected a position of two or more numbers, got ${text}`);
  }
  return numbers;
}

/**
 * Groups the numbers of a `<gml:posList>` into positions.
 *
 * @param numbers - The `value` of the parsed element.
 * @param dimension - How many numbers a position has: the `srsDimension` of the
 * element, or of the geometry it is in.
 * @throws {@link CoordinatesError} When the numbers do not fill the last
 * position, or are not finite.
 *
 * @example
 * ```ts
 * parsePosList([1, 2, 3, 4]); // [[1, 2], [3, 4]]
 * ```
 */
export function parsePosList(numbers: readonly number[], dimension: number = 2): Position[] {
  if (!Number.isInteger(dimension) || dimension < 2 || numbers.length % dimension !== 0) {
    throw new CoordinatesError(
      `${numbers.length} numbers are not positions of the dimension ${dimension}`,
    );
  }
  return Array.from({ length: numbers.length / dimension }, (_, index) => {
    const position = numbers.slice(index * dimension, (index + 1) * dimension);
    return checked(position, `[${position.join(", ")}]`);
  });
}

function checkedAll(positions: readonly Position[]): readonly Position[] {
  for (const position of positions) {
    checked(position, `[${position.join(", ")}]`);
    if (position.length !== positions[0]?.length) {
      throw new CoordinatesError("expected positions of the same dimension");
    }
  }
  return positions;
}

/**
 * Writes positions as the text of a `<gml:coordinates>`. It is the reverse of
 * {@link parseCoordinates}.
 *
 * @throws {@link CoordinatesError} When a number is not finite, or the positions
 * are not of the same dimension.
 */
export function formatCoordinates(positions: readonly Position[]): string {
  return checkedAll(positions)
    .map((position) => position.join(","))
    .join(" ");
}

/**
 * Writes positions as the `value` of a `<gml:posList>`. It is the reverse of
 * {@link parsePosList}: set `srsDimension` when they have more than two numbers.
 *
 * @throws {@link CoordinatesError} When a number is not finite, or the positions
 * are not of the same dimension.
 */
export function formatPosList(positions: readonly Position[]): number[] {
  return checkedAll(positions).flat();
}
