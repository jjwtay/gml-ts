/** Compares a geometry with the expected one. */
const near = (a, b) => Math.abs(a - b) < 1e-6;
const flat = (position) => position.slice(0, 2);
const swap = ([x, y, ...rest]) => [y, x, ...rest];
const same = (position) => position;

const mapPositions = (value, change) =>
  typeof value[0] === "number" ? change(value) : value.map((item) => mapPositions(item, change));

const mapGeometry = (geometry, change) =>
  geometry.type === "GeometryCollection"
    ? { ...geometry, geometries: geometry.geometries.map((item) => mapGeometry(item, change)) }
    : { ...geometry, coordinates: mapPositions(geometry.coordinates, change) };

/** Leaves out positions that repeat the one before: no fault in a line. */
function withoutRepeats(value) {
  if (typeof value[0] === "number") {
    return value;
  }
  return typeof value[0]?.[0] === "number"
    ? value.filter((p, index) => index === 0 || String(p) !== String(value[index - 1]))
    : value.map(withoutRepeats);
}

const key = (position) => position.map((value) => Number(Number(value).toFixed(6))).join(",");

/** A ring without its start and direction, which can differ. */
function ringKey(ring) {
  const isClosed = key(ring[0]) === key(ring.at(-1));
  return ring.slice(0, -1).map(key).toSorted().join(" ") + (isClosed ? "" : "OPEN");
}

const polygonKey = (polygon) => polygon.map(ringKey).join("/");

function canonical(geometry) {
  if (geometry.type === "GeometryCollection") {
    return `GeometryCollection:${geometry.geometries.map(canonical).join("|")}`;
  }
  let { type, coordinates } = geometry;
  if (type !== "MultiPoint") {
    coordinates = withoutRepeats(coordinates);
  }
  if (type.startsWith("Multi") && coordinates.length === 1) {
    type = type.slice("Multi".length);
    [coordinates] = coordinates;
  }
  if (type === "Polygon") {
    return `${type}:${polygonKey(coordinates)}`;
  }
  return type === "MultiPolygon"
    ? `${type}:${coordinates.map(polygonKey).join(";")}`
    : `${type}:${JSON.stringify(mapPositions(coordinates, (p) => [key(p)]))}`;
}

const isLine = (line) => typeof line?.[0]?.[0] === "number";

const isAt = (position, [x, y]) => near(position[0], x) && near(position[1], y);

function judgeArc(line, { center, r, start, end }) {
  const isOnArc = line.every(([x, y]) => near(Math.hypot(x - center[0], y - center[1]), r));
  if (!isOnArc) {
    return "wrong";
  }
  return isAt(line[0], start) && isAt(line.at(-1), end) && line.length >= 8
    ? "ok"
    : "control points only";
}

/** Within 1%, so that both a sphere and an ellipsoid will do. */
function judgeCircle(line, { center: [longitude, latitude], metres }) {
  const isOnCircle = line.every(([x, y]) => {
    const east = (x - longitude) * 111_320 * Math.cos((latitude * Math.PI) / 180);
    const north = (y - latitude) * 111_320;
    return Math.abs(Math.hypot(east, north) / metres - 1) < 0.01;
  });
  const turned = new Set(
    line.map(([x, y]) => Math.floor((Math.atan2(y - latitude, x - longitude) / Math.PI + 1) * 2)),
  );
  const isClosed = near(line[0][0], line.at(-1)[0]) && near(line[0][1], line.at(-1)[1]);
  return isOnCircle && isClosed && turned.size >= 4 && line.length >= 8 ? "ok" : "wrong";
}

/**
 * `ok`, `swapped` (right but for the order of latitude and longitude), `missing`,
 * `height lost`, `control points only` or `wrong`.
 */
export function judge(geometry, want) {
  if (!geometry) {
    return "missing";
  }
  if (JSON.stringify(geometry).includes("null")) {
    return "wrong";
  }
  const special = want.arc ? judgeArc : want.circle ? judgeCircle : undefined;
  if (special !== undefined) {
    const line =
      geometry.type === "Polygon" ? geometry.coordinates[0] : (geometry.coordinates ?? []);
    if (!isLine(line)) {
      return "wrong";
    }
    const verdict = special(line, want.arc ?? want.circle);
    if (verdict !== "wrong") {
      return verdict;
    }
    return special(line.map(swap), want.arc ?? want.circle) === "ok" ? "swapped" : "wrong";
  }
  const heights = want.z ? same : flat;
  try {
    const got = mapGeometry(geometry, heights);
    const expected = canonical(want);
    if (canonical(got) === expected) {
      return "ok";
    }
    if (canonical(mapGeometry(got, swap)) === expected) {
      return "swapped";
    }
    const isFlat = canonical(mapGeometry(geometry, flat)) === canonical(mapGeometry(want, flat));
    return want.z && isFlat ? "height lost" : "wrong";
  } catch {
    return "wrong";
  }
}

/** Fails when the judge does not take the expected answers, or takes swapped ones. */
export function checkJudge(cases) {
  for (const { name, want } of cases) {
    if (want.arc || want.circle) {
      continue;
    }
    const got = [judge(want, want), judge(mapGeometry(want, swap), want)];
    if (got.join() !== "ok,swapped") {
      throw new Error(`the judge is broken for "${name}": ${got.join()}`);
    }
  }
  const { want } = cases.find((item) => item.want.circle);
  const circle = (metres) => ({
    type: "LineString",
    coordinates: Array.from({ length: 33 }, (_, index) => {
      const angle = ((index % 32) / 16) * Math.PI;
      const degrees = metres / 111_320;
      const [x, y] = want.circle.center;
      return [
        x + (degrees * Math.cos(angle)) / Math.cos((y * Math.PI) / 180),
        y + degrees * Math.sin(angle),
      ];
    }),
  });
  if (judge(circle(1000), want) !== "ok" || judge(circle(1100), want) !== "wrong") {
    throw new Error("the judge is broken for circles");
  }
}
