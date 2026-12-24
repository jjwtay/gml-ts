/**
 * The cases, with answers that were worked out by hand and not with any library.
 * Keep them as they are, so that results stay comparable. Add new ones at the end
 * of their group, and say so in the report.
 */
const U = 'srsName="urn:ogc:def:crs:EPSG::4326"',
  S = 'srsName="http://www.opengis.net/gml/srs/epsg.xml#4326"';
let n = 0;
const id = () => `gml:id="i${++n}"`;
const pl = (t) => `<gml:posList>${t}</gml:posList>`;
const LS = (t, a = "") => `<gml:LineString ${id()} ${a}>${pl(t)}</gml:LineString>`;
const LR = (t) => `<gml:LinearRing>${pl(t)}</gml:LinearRing>`;
const PG = (t, a = "", i = "") =>
  `<gml:Polygon ${id()} ${a}><gml:exterior>${LR(t)}</gml:exterior>${i && `<gml:interior>${LR(i)}</gml:interior>`}</gml:Polygon>`;
const CV = (s, a = "") => `<gml:Curve ${id()} ${a}><gml:segments>${s}</gml:segments></gml:Curve>`;
const SG = (t) => `<gml:LineStringSegment>${pl(t)}</gml:LineStringSegment>`;
// squares, latitude first: A = lon 10..12, lat 50..52; B = lon 20..22
const A = "50 10 50 12 52 12 52 10 50 10",
  B = "50 20 50 22 52 22 52 20 50 20",
  H = "50.5 10.5 51.5 10.5 51.5 11.5 50.5 11.5 50.5 10.5";
const rA = [
    [10, 50],
    [12, 50],
    [12, 52],
    [10, 52],
    [10, 50],
  ],
  rB = [
    [20, 50],
    [22, 50],
    [22, 52],
    [20, 52],
    [20, 50],
  ],
  rH = [
    [10.5, 50.5],
    [10.5, 51.5],
    [11.5, 51.5],
    [11.5, 50.5],
    [10.5, 50.5],
  ];
const P = (...r) => ({ type: "Polygon", coordinates: r }),
  MP = (...p) => ({ type: "MultiPolygon", coordinates: p.map((r) => [r]) }),
  L = (c) => ({ type: "LineString", coordinates: c }),
  ML = (...l) => ({ type: "MultiLineString", coordinates: l });
const wfs2 = (
  g,
  {
    ns = 'xmlns:gml="http://www.opengis.net/gml/3.2"',
    bounds = "",
    extra = "",
    member = ["<gml:featureMember>", "</gml:featureMember>"],
    attr = "gml:id",
    coll = ['<gml:FeatureCollection gml:id="fc"', "</gml:FeatureCollection>"],
  } = {},
) =>
  `<?xml version="1.0"?>${coll[0]} ${ns} xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:app="http://e.x/app">${bounds}${member[0]}<app:Road ${attr}="r1"><app:name>Main</app:name>${extra}<app:geometryProperty>${g}</app:geometryProperty></app:Road>${member[1]}${coll[1]}`;
const g31 = {
  ns: 'xmlns:gml="http://www.opengis.net/gml" xmlns:wfs="http://www.opengis.net/wfs"',
  coll: ["<wfs:FeatureCollection", "</wfs:FeatureCollection>"],
};
const c = [];
const add = (group, name, g, want, o) => c.push({ group, name, xml: wfs2(g, o), want });
add("basic", "Point (pos)", `<gml:Point ${id()} ${U}><gml:pos>50 10</gml:pos></gml:Point>`, {
  type: "Point",
  coordinates: [10, 50],
});
add(
  "basic",
  "LineString (posList)",
  LS("50 10 51 11 52 12", U),
  L([
    [10, 50],
    [11, 51],
    [12, 52],
  ]),
);
add(
  "basic",
  "LineString (several pos)",
  `<gml:LineString ${id()} ${U}><gml:pos>50 10</gml:pos><gml:pos>51 11</gml:pos><gml:pos>52 12</gml:pos></gml:LineString>`,
  L([
    [10, 50],
    [11, 51],
    [12, 52],
  ]),
);
add("basic", "Polygon with a hole", PG(A, U, H), P(rA, rH));
add(
  "basic",
  "MultiPoint",
  `<gml:MultiPoint ${id()} ${U}><gml:pointMember><gml:Point ${id()}><gml:pos>50 10</gml:pos></gml:Point></gml:pointMember><gml:pointMember><gml:Point ${id()}><gml:pos>51 11</gml:pos></gml:Point></gml:pointMember></gml:MultiPoint>`,
  {
    type: "MultiPoint",
    coordinates: [
      [10, 50],
      [11, 51],
    ],
  },
);
add(
  "basic",
  "MultiCurve of LineStrings",
  `<gml:MultiCurve ${id()} ${U}><gml:curveMember>${LS("50 10 51 11")}</gml:curveMember><gml:curveMember>${LS("52 12 53 13")}</gml:curveMember></gml:MultiCurve>`,
  ML(
    [
      [10, 50],
      [11, 51],
    ],
    [
      [12, 52],
      [13, 53],
    ],
  ),
);
add(
  "basic",
  "MultiSurface of Polygons",
  `<gml:MultiSurface ${id()} ${U}><gml:surfaceMember>${PG(A)}</gml:surfaceMember><gml:surfaceMember>${PG(B)}</gml:surfaceMember></gml:MultiSurface>`,
  MP(rA, rB),
);
add(
  "basic",
  "Curve, one straight segment",
  CV(SG("50 10 51 11 52 12"), U),
  L([
    [10, 50],
    [11, 51],
    [12, 52],
  ]),
);
add(
  "basic",
  "Surface, one patch",
  `<gml:Surface ${id()} ${U}><gml:patches><gml:PolygonPatch><gml:exterior>${LR(A)}</gml:exterior></gml:PolygonPatch></gml:patches></gml:Surface>`,
  P(rA),
);
add("basic", "GML 3.1 Polygon in WFS 1.1", PG(A, U), P(rA), g31);
add(
  "basic",
  "GML 2 Polygon (coordinates)",
  `<gml:Polygon ${S}><gml:outerBoundaryIs><gml:LinearRing><gml:coordinates>10,50 12,50 12,52 10,52 10,50</gml:coordinates></gml:LinearRing></gml:outerBoundaryIs></gml:Polygon>`,
  P(rA),
  { ...g31, attr: "fid" },
);
add(
  "complex",
  "Curve, two segments",
  CV(SG("50 10 51 11") + SG("51 11 52 12"), U),
  L([
    [10, 50],
    [11, 51],
    [12, 52],
  ]),
);
add(
  "complex",
  "Surface, two patches",
  `<gml:Surface ${id()} ${U}><gml:patches><gml:PolygonPatch><gml:exterior>${LR(A)}</gml:exterior></gml:PolygonPatch><gml:PolygonPatch><gml:exterior>${LR(B)}</gml:exterior></gml:PolygonPatch></gml:patches></gml:Surface>`,
  MP(rA, rB),
);
add("complex", "Arc through three points", CV(`<gml:Arc>${pl("50 10 51 11 50 12")}</gml:Arc>`, U), {
  arc: { center: [11, 50], r: 1, start: [10, 50], end: [12, 50] },
});
add(
  "complex",
  "Circle through three points",
  CV(`<gml:Circle>${pl("50 10 51 11 50 12")}</gml:Circle>`, U),
  { arc: { center: [11, 50], r: 1, start: [10, 50], end: [10, 50] } },
);
add(
  "complex",
  "CompositeCurve",
  `<gml:CompositeCurve ${id()} ${U}><gml:curveMember>${LS("50 10 51 11")}</gml:curveMember><gml:curveMember>${LS("51 11 52 12")}</gml:curveMember></gml:CompositeCurve>`,
  L([
    [10, 50],
    [11, 51],
    [12, 52],
  ]),
);
add(
  "complex",
  "OrientableCurve, reversed",
  `<gml:OrientableCurve ${id()} ${U} orientation="-"><gml:baseCurve>${LS("50 10 51 11 52 12")}</gml:baseCurve></gml:OrientableCurve>`,
  L([
    [12, 52],
    [11, 51],
    [10, 50],
  ]),
);
add(
  "complex",
  "Polygon with a Ring of curves",
  `<gml:Polygon ${id()} ${U}><gml:exterior><gml:Ring><gml:curveMember>${LS("50 10 50 12 52 12")}</gml:curveMember><gml:curveMember>${LS("52 12 52 10 50 10")}</gml:curveMember></gml:Ring></gml:exterior></gml:Polygon>`,
  P(rA),
);
add(
  "complex",
  "CompositeSurface",
  `<gml:CompositeSurface ${id()} ${U}><gml:surfaceMember>${PG(A)}</gml:surfaceMember><gml:surfaceMember>${PG(B)}</gml:surfaceMember></gml:CompositeSurface>`,
  MP(rA, rB),
);
add(
  "complex",
  "MultiGeometry",
  `<gml:MultiGeometry ${id()} ${U}><gml:geometryMember><gml:Point ${id()}><gml:pos>50 10</gml:pos></gml:Point></gml:geometryMember><gml:geometryMember>${LS("50 10 51 11")}</gml:geometryMember></gml:MultiGeometry>`,
  {
    type: "GeometryCollection",
    geometries: [
      { type: "Point", coordinates: [10, 50] },
      L([
        [10, 50],
        [11, 51],
      ]),
    ],
  },
);
add(
  "complex",
  "Ring linked with xlink:href",
  `<gml:MultiSurface ${id()} ${U}><gml:surfaceMember xlink:href="#pp"/><gml:surfaceMember>${PG(B)}</gml:surfaceMember></gml:MultiSurface>`,
  MP(rA, rB),
  { extra: `<app:part>${PG(A, U).replace(/gml:id="\w+"/, 'gml:id="pp"')}</app:part>`, sel: 1 },
);
c.at(-1).geometryName = "geometryProperty";
add(
  "complex",
  "CircleByCenterPoint",
  CV(
    `<gml:CircleByCenterPoint numArc="1"><gml:pos>50 10</gml:pos><gml:radius uom="m">1000</gml:radius></gml:CircleByCenterPoint>`,
    U,
  ),
  { circle: { center: [10, 50], metres: 1000 } },
);
add(
  "coordinates",
  "CRS84: longitude first",
  `<gml:Point ${id()} srsName="urn:ogc:def:crs:OGC:1.3:CRS84"><gml:pos>10 50</gml:pos></gml:Point>`,
  { type: "Point", coordinates: [10, 50] },
);
add(
  "coordinates",
  "srsName only on the collection bounds",
  `<gml:Point ${id()}><gml:pos>50 10</gml:pos></gml:Point>`,
  { type: "Point", coordinates: [10, 50] },
  {
    bounds: `<gml:boundedBy><gml:Envelope ${U}><gml:lowerCorner>50 10</gml:lowerCorner><gml:upperCorner>50 10</gml:upperCorner></gml:Envelope></gml:boundedBy>`,
  },
);
add(
  "coordinates",
  "3D posList (srsDimension)",
  `<gml:LineString ${id()} srsName="urn:ogc:def:crs:EPSG::4979" srsDimension="3">${pl("50 10 100 51 11 200")}</gml:LineString>`,
  {
    ...L([
      [10, 50, 100],
      [11, 51, 200],
    ]),
    z: true,
  },
);
add(
  "coordinates",
  "3D with srsDimension on posList",
  `<gml:LineString ${id()} ${U}><gml:posList srsDimension="3">50 10 100 51 11 200</gml:posList></gml:LineString>`,
  {
    ...L([
      [10, 50, 100],
      [11, 51, 200],
    ]),
    z: true,
  },
);
add(
  "xml",
  "another prefix than gml:",
  `<gml:Point ${id()} ${U}><gml:pos>50 10</gml:pos></gml:Point>`,
  { type: "Point", coordinates: [10, 50] },
);
c.at(-1).xml = c.at(-1).xml.replaceAll("gml:", "g:").replace("xmlns:gml", "xmlns:g");
add("xml", "GML as the default namespace", PG(A, U), P(rA));
c.at(-1).xml = c
  .at(-1)
  .xml.replace("xmlns:gml", "xmlns")
  .replace(/gml:id/g, "GID")
  .replaceAll("gml:", "")
  .replaceAll("GID", "gml:id")
  .replace("xmlns=", 'xmlns:gml="http://www.opengis.net/gml/3.2" xmlns=');
add(
  "xml",
  "line breaks in a posList",
  LS("\n 50 10\n\t51 11\n 52 12\n", U),
  L([
    [10, 50],
    [11, 51],
    [12, 52],
  ]),
);
export const cases = c;
const mem = (i, x) =>
  `<gml:featureMember><app:Road gml:id="r${i}">${x}<app:geometryProperty><gml:Point gml:id="p${i}" ${U}><gml:pos>50 10</gml:pos></gml:Point></app:geometryProperty></app:Road></gml:featureMember>`;
export const props = wfs2("").replace(
  /<gml:featureMember>.*<\/gml:featureMember>/s,
  mem(
    1,
    `<app:code>007</app:code><app:tag>a</app:tag><app:tag>b</app:tag><app:big>12345678901234567890</app:big><app:esc>a &amp; b</app:esc><app:owner><app:Person><app:first>Ann</app:first></app:Person></app:owner>`,
  ) + mem(2, `<app:code>1.10</app:code>`),
);
