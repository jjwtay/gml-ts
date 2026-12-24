/** Lengths and angles with their units. */
import { CoordinatesError } from "@gml-ts/parser";

/** A number with its unit, as the `uom` has it. */
export interface Measure {
  readonly value: number;
  readonly uom: string;
}

const NAUTICAL_MILE = 1852;
const STATUTE_MILE = 1609.344;
const FOOT = 0.3048;

/** Units of length in metres. Those in brackets are of UCUM. */
const LENGTHS: ReadonlyMap<string, number> = /* @__PURE__ */ new Map([
  ["m", 1],
  ["km", 1000],
  ["nm", NAUTICAL_MILE],
  ["[nmi_i]", NAUTICAL_MILE],
  ["mi", STATUTE_MILE],
  ["[mi_i]", STATUTE_MILE],
  ["ft", FOOT],
  ["[ft_i]", FOOT],
]);
/** Units of angles in degrees. */
const ANGLES: ReadonlyMap<string, number> = /* @__PURE__ */ new Map([
  ["deg", 1],
  ["rad", 180 / Math.PI],
]);

function convert({ value, uom }: Measure, units: ReadonlyMap<string, number>, what: string) {
  const unit = units.get(uom.trim().toLowerCase());
  if (unit === undefined) {
    throw new CoordinatesError(`the unit "${uom}" of ${what} is not known`);
  }
  return value * unit;
}

/** A length in metres. */
export function metresOf(measure: Measure): number {
  return convert(measure, LENGTHS, "a radius");
}

/** An angle in degrees. */
export function degreesOf(measure: Measure): number {
  return convert(measure, ANGLES, "an angle");
}
