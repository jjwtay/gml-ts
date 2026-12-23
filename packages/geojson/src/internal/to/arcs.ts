/** Arcs as lines. */
import type { Position } from "@gml-ts/parser";

interface Center {
  readonly x: number;
  readonly y: number;
}

/** The middle of the circle through three positions, or `undefined` when they are on a line. */
function centerOf(a: Position, b: Position, c: Position): Center | undefined {
  // Relative to `a`: coordinates of maps are large, and their squares lose digits.
  const [ax = 0, ay = 0] = a;
  const [bx, by] = [(b[0] ?? 0) - ax, (b[1] ?? 0) - ay];
  const [cx, cy] = [(c[0] ?? 0) - ax, (c[1] ?? 0) - ay];
  const cross = 2 * (bx * cy - by * cx);
  const b2 = bx * bx + by * by;
  const c2 = cx * cx + cy * cy;
  const x = (cy * b2 - by * c2) / cross;
  const y = (bx * c2 - cx * b2) / cross;
  return Number.isFinite(x) && Number.isFinite(y) ? { x: x + ax, y: y + ay } : undefined;
}

/** `angle` as one from 0 up to a whole turn. */
function positive(angle: number): number {
  const turn = 2 * Math.PI;
  return ((angle % turn) + turn) % turn;
}

/**
 * The arc from `a` through `b` to `c`, or with `isCircle` the whole circle from
 * `a` to itself, in lines of which a circle has `perCircle`.
 */
export function arcLine(
  [a, b, c]: readonly [Position, Position, Position],
  perCircle: number,
  isCircle: boolean,
): Position[] {
  const center = centerOf(a, b, c);
  if (center === undefined) {
    return [a, b, c];
  }
  const { x, y } = center;
  const angleOf = ([px = 0, py = 0]: Position): number => Math.atan2(py - y, px - x);
  const start = angleOf(a);
  const toMiddle = positive(angleOf(b) - start);
  const toEnd = positive(angleOf(c) - start);
  const isLeft = toMiddle <= toEnd;
  const turn = 2 * Math.PI;
  const whole = isCircle ? turn : isLeft ? toEnd : turn - toEnd;
  const sweep = isLeft ? whole : -whole;
  // Less a little, so that a half circle is not a line more because of rounding.
  const steps = Math.max(2, Math.ceil((whole / turn) * perCircle - 1e-9));
  const radius = Math.hypot((a[0] ?? 0) - x, (a[1] ?? 0) - y);
  const end = isCircle ? a : c;
  const between = Array.from({ length: steps - 1 }, (_, index) => {
    const part = (index + 1) / steps;
    const angle = start + sweep * part;
    const heights = a
      .slice(2)
      .map((height, at) => height + ((end[at + 2] ?? height) - height) * part);
    return [x + radius * Math.cos(angle), y + radius * Math.sin(angle), ...heights];
  });
  return [a, ...between, end];
}
