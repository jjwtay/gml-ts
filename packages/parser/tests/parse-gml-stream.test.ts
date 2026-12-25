import { XmlDataError, XmlParseError } from "@xmlez/adapter";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as gml2 from "../src/gml2.js";
import * as gml31 from "../src/gml31.js";
import * as gml32 from "../src/gml32.js";
import {
  featuresOf,
  type Gml32Document,
  type GmlDocument,
  type GmlFeature,
  type GmlReadReport,
  parseGml,
  parseGmlStream,
  type ParseGmlStreamOptions,
  ServiceExceptionError,
} from "../src/index.js";
import { ROAD_2, ROADS_32 } from "./documents.js";
import { fixtures, readFixture } from "./fixtures.js";

const NS =
  'xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:app="urn:app"';
const NS_31 =
  'xmlns:wfs="http://www.opengis.net/wfs" xmlns:gml="http://www.opengis.net/gml" xmlns:app="urn:app"';
const road = (id: string, inside = "") => `<app:Road gml:id="${id}">${inside}</app:Road>`;
const member = (id: string, inside = "") => `<wfs:member>${road(id, inside)}</wfs:member>`;
const collection = (inside: string, ns = NS) =>
  `<wfs:FeatureCollection ${ns}>${inside}</wfs:FeatureCollection>`;
const bounds = (corner: string) =>
  `<wfs:boundedBy><gml:Envelope srsName="EPSG:4326"><gml:lowerCorner>${corner}</gml:lowerCorner><gml:upperCorner>3 4</gml:upperCorner></gml:Envelope></wfs:boundedBy>`;

const city = (inside: string) =>
  `<c:CityModel xmlns:c="urn:c" xmlns:gml="http://www.opengis.net/gml" xmlns:xlink="http://www.w3.org/1999/xlink">${inside}</c:CityModel>`;
const building = (id: string) =>
  `<c:cityObjectMember><c:Building gml:id="${id}"/></c:cityObjectMember>`;
const point = (inside: string) => `<app:at><gml:Point>${inside}</gml:Point></app:at>`;

const old = (inside: string) =>
  `<gml:featureMember><app:Road>${point(inside)}</app:Road></gml:featureMember>`;

/** Ends a document after each member. */
const EACH: ParseGmlStreamOptions = { batchSize: 1 };

async function all<T>(documents: AsyncIterable<T>): Promise<T[]> {
  const result: T[] = [];
  for await (const document of documents) {
    result.push(document);
  }
  return result;
}

/** What comes before the error, and the error. */
async function untilError(documents: AsyncIterable<GmlDocument>) {
  const before: GmlDocument[] = [];
  try {
    for await (const document of documents) {
      before.push(document);
    }
  } catch (error) {
    return { before, error };
  }
  throw new Error("expected an error");
}

const stream = (xml: string, options: ParseGmlStreamOptions = EACH) =>
  all(parseGmlStream([xml], adapter, options));

const features = (documents: readonly GmlDocument[]): GmlFeature[] =>
  documents.flatMap((document) => [...featuresOf(document)].map(({ feature }) => feature));

const ids = (documents: readonly GmlDocument[]) => features(documents).map(({ id }) => id);

/** The reports without the index of an element that can be the only one. */
const places = (reports: readonly GmlReadReport[]) =>
  reports.map(({ reason, path }) => `${reason} ${path.replaceAll("[0]", "")}`);

describe("parseGmlStream", () => {
  it("gives documents with some of the members and all of what is before them", async () => {
    const documents = await stream(
      collection(bounds("1 2") + member("a") + member("b") + member("c")),
    );
    expect(ids(documents)).toEqual(["a", "b", "c"]);
    expect(documents).toHaveLength(3);
    for (const { version, content } of documents) {
      expect(version).toBe("3.2");
      expect(content).toMatchObject({
        kind: "FeatureCollection",
        name: "FeatureCollection",
        boundedBy: { Envelope: { srsName: "EPSG:4326" } },
        memberElement: { name: "member" },
      });
    }
  });

  it("gives one document for a source that is shorter than batchSize", async () => {
    expect(await stream(ROADS_32, {})).toStrictEqual([parseGml(ROADS_32, adapter)]);
  });

  it("reads bytes, in chunks that end anywhere, and streams", async () => {
    const xml = collection(member("ä€") + member("b"));
    const bytes = new TextEncoder().encode(xml);
    const chunks = Array.from({ length: Math.ceil(bytes.length / 7) }, (_, index) =>
      bytes.slice(index * 7, index * 7 + 7),
    );
    expect(ids(await all(parseGmlStream(chunks, adapter, EACH)))).toEqual(["ä€", "b"]);
    const body = new Response(xml).body ?? [];
    expect(ids(await all(parseGmlStream(body, adapter, EACH)))).toEqual(["ä€", "b"]);
  });

  it("gives a document before the source has ended", async () => {
    let isAtEnd = false;
    async function* source() {
      yield `<wfs:FeatureCollection ${NS}>${member("a")}${member("b")}<wfs:member>`;
      isAtEnd = true;
      yield `${road("c")}</wfs:member></wfs:FeatureCollection>`;
    }
    for await (const document of parseGmlStream(source(), adapter, EACH)) {
      expect(ids([document])).toEqual(["a"]);
      expect(isAtEnd).toBe(false);
      break;
    }
  });

  it.each([1, 700, 5000])("reads the features of every file, batchSize %i", async (batchSize) => {
    for (const file of fixtures) {
      const xml = readFixture(file);
      const wholeReports: GmlReadReport[] = [];
      const partReports: GmlReadReport[] = [];
      const whole = parseGml(xml, adapter, { onReport: (report) => wholeReports.push(report) });
      const parts = await stream(xml, {
        batchSize,
        onReport: (report) => partReports.push(report),
      });
      expect(features(parts), file).toStrictEqual(features([whole]));
      expect(places(partReports), file).toEqual(places(wholeReports));
      for (const { version, content } of parts) {
        expect(version, file).toBe(whole.version);
        expect(content.kind, file).toBe(whole.content.kind);
      }
    }
  });

  it("ends documents inside of gml:featureMembers", async () => {
    const xml = collection(
      `<gml:featureMembers>${road("a")}${road("b")}</gml:featureMembers>`,
      NS_31,
    );
    const documents = await stream(xml);
    expect(documents.map((document) => ids([document]))).toEqual([["a"], ["b"]]);
  });

  it("ends documents inside of a collection in a collection", async () => {
    const inner = `<wfs:member><wfs:FeatureCollection>${bounds("5 6")}${member("a")}${member("b")}</wfs:FeatureCollection></wfs:member>`;
    const documents = await stream(collection(bounds("1 2") + inner + member("c")));
    expect(documents.map((document) => ids([document]))).toEqual([["a"], ["b"], ["c"]]);
    expect(documents[1]?.content).toMatchObject({
      boundedBy: { Envelope: { lowerCorner: { value: [1, 2] } } },
      members: [{ boundedBy: { Envelope: { lowerCorner: { value: [5, 6] } } } }],
    });
  });

  it("ends documents after the members of application schemas", async () => {
    const link = '<c:cityObjectMember xlink:href="#a"/>';
    const documents = await stream(city(building("a") + link + building("b")));
    expect(ids(documents)).toEqual(["a", "b"]);
    // One with only a link is a collection too, as the others are.
    expect(documents.map(({ content }) => content.kind)).toEqual(
      documents.map(() => "FeatureCollection"),
    );
  });

  it("gives what comes between and after the members once, in its place", async () => {
    const xml = collection(
      `<app:first>1</app:first>${member("a")}<app:between>2</app:between>${member("b")}<app:last>3</app:last>`,
    );
    const documents = await stream(xml);
    const texts = documents.map(({ content }) =>
      "properties" in content
        ? content.properties?.map((property) => (property.kind === "text" ? property.text : ""))
        : [],
    );
    expect(texts.flat().filter((text) => text === "1")).toHaveLength(documents.length);
    expect(texts.flat().filter((text) => text === "2")).toHaveLength(1);
    expect(texts.flat().filter((text) => text === "3")).toHaveLength(1);
  });

  it("keeps a feature that is no collection whole", async () => {
    const xml = `<app:Road ${NS} gml:id="a"><app:lanes>1</app:lanes><app:lanes>2</app:lanes></app:Road>`;
    expect(await stream(xml)).toStrictEqual([parseGml(xml, adapter)]);
    const withMember = `<app:Club ${NS} gml:id="a"><app:member>Ann</app:member></app:Club>`;
    expect(await stream(withMember)).toStrictEqual([parseGml(withMember, adapter)]);
  });

  it("does not cut a feature that has members which are no features", async () => {
    const xml = `<app:Club ${NS} gml:id="a"><app:member>Ann</app:member><app:member>Bob</app:member></app:Club>`;
    const { before, error } = await untilError(parseGmlStream([xml], adapter, EACH));
    expect(before).toEqual([]);
    expect(error).toBeInstanceOf(XmlDataError);
    expect(String(error)).toContain("batchSize");
    expect(await stream(xml, {})).toStrictEqual([parseGml(xml, adapter)]);
  });

  it("keeps a geometry of another schema whole", async () => {
    const xml = `<app:Spot ${NS} gml:id="a"><gml:pos>1 2</gml:pos><app:member>x</app:member><app:member>y</app:member></app:Spot>`;
    const geometryElements = { "{urn:app}Spot": "Point" };
    expect(await stream(xml, { ...EACH, geometryElements })).toStrictEqual([
      parseGml(xml, adapter, { geometryElements }),
    ]);
  });
});

describe("the read options of parseGmlStream", () => {
  it("knows members in a namespace that has an alias, or without a declared prefix", async () => {
    const inside = `<gml:featureMembers><app:Road fid="a"/><app:Road fid="b"/></gml:featureMembers>`;
    const aliased = `<app:Roads xmlns:app="urn:app" xmlns:gml="urn:old">${inside}</app:Roads>`;
    const read = { namespaceAliases: { "urn:old": "http://www.opengis.net/gml" } };
    expect(await stream(aliased, { ...EACH, read })).toHaveLength(2);
    const undeclared = `<app:Roads xmlns:app="urn:app">${inside}</app:Roads>`;
    const documents = await stream(undeclared);
    expect(documents).toHaveLength(2);
    expect(ids(documents)).toEqual(["a", "b"]);
  });

  it("throws the error of a service", async () => {
    const xml =
      '<ows:ExceptionReport xmlns:ows="http://www.opengis.net/ows/1.1"><ows:Exception exceptionCode="X"/></ows:ExceptionReport>';
    await expect(stream(xml)).rejects.toThrow(ServiceExceptionError);
  });

  it("needs onReport to report errors", async () => {
    await expect(stream(ROADS_32, { errors: "report" })).rejects.toThrow(TypeError);
  });

  it("limits the size of a document with maxDocumentSize", async () => {
    const xml = collection(member("a") + member("b", `<app:n>${"x".repeat(2000)}</app:n>`));
    const { before, error } = await untilError(
      parseGmlStream([xml], adapter, { ...EACH, maxDocumentSize: 1000 }),
    );
    expect(ids(before)).toEqual(["a"]);
    expect(error).toBeInstanceOf(XmlParseError);
  });
});

describe("the reports of parseGmlStream", () => {
  const bad = (id: string) =>
    member(id, '<app:at><gml:Point gml:id="p"><gml:pos>x</gml:pos></gml:Point></app:at>');

  it("has the paths of the whole document, and what is repeated once", async () => {
    const reports: GmlReadReport[] = [];
    const inner = `<wfs:member><wfs:FeatureCollection>${member("c")}${bad("d")}</wfs:FeatureCollection></wfs:member>`;
    const xml = collection(bounds("x") + bad("a") + bad("b") + inner);
    const options = { errors: "report", onReport: (r: GmlReadReport) => reports.push(r) } as const;
    await stream(xml, { ...EACH, ...options });
    const parts = reports.splice(0);
    parseGml(xml, adapter, options);
    expect(places(parts)).toEqual(places(reports));
    expect(places(parts).some((place) => place.includes("/member[2]/"))).toBe(true);
  });

  it("has the path of the whole document in an error", async () => {
    const xml = collection(member("a") + member("b") + bad("c"));
    const { before, error } = await untilError(parseGmlStream([xml], adapter, EACH));
    expect(ids(before)).toEqual(["a", "b"]);
    expect(error).toMatchObject({
      path: expect.stringMatching(/^\/FeatureCollection\/member\[2\]\/Road\/at\/Point/),
    });
  });

  it.each([
    ["after all members", member("a") + member("b") + bounds("1 2")],
    ["between them", member("a") + bounds("1 2") + member("b") + member("c")],
  ])("tells once of bounds that come %s", async (_where, inside) => {
    const reports: GmlReadReport[] = [];
    await stream(collection(inside), { ...EACH, onReport: (report) => reports.push(report) });
    expect(reports).toMatchObject([{ reason: "lateBounds", path: "/FeatureCollection/boundedBy" }]);
  });

  it("does not tell of bounds that every document has", async () => {
    const reports: GmlReadReport[] = [];
    const onReport = (report: GmlReadReport) => reports.push(report);
    await stream(collection(bounds("1 2") + member("a") + member("b")), { ...EACH, onReport });
    await stream(collection(member("a") + member("b") + bounds("1 2")), { onReport });
    expect(reports).toEqual([]);
  });
});

describe("the version in parseGmlStream", () => {
  const pos = old("<gml:pos>1 2</gml:pos>");
  const coordinates = old("<gml:coordinates>1,2</gml:coordinates>");
  const nothing = "<gml:featureMember><app:Road><app:n>1</app:n></app:Road></gml:featureMember>";

  it("is that of the first document for all", async () => {
    const documents = await stream(collection(coordinates + nothing + coordinates, NS_31));
    expect(documents.map(({ version }) => version)).toEqual(["2", "2", "2"]);
    const newer = await stream(collection(pos + coordinates + nothing, NS_31));
    expect(newer.map(({ version }) => version)).toEqual(["3.1", "3.1", "3.1"]);
  });

  it.each([
    ["GML 3.1 after GML 2", coordinates + pos],
    ["GML 2 after members without geometry", nothing + coordinates],
  ])("is an error when a later one contradicts it: %s", async (_name, inside) => {
    const xml = collection(inside, NS_31);
    const { before, error } = await untilError(parseGmlStream([xml], adapter, EACH));
    expect(before).toHaveLength(1);
    expect(error).toBeInstanceOf(XmlDataError);
    expect(String(error)).toContain("version");
    const version = parseGml(xml, adapter).version;
    const documents = await stream(xml, { ...EACH, version });
    expect(features(documents)).toStrictEqual(features([parseGml(xml, adapter)]));
  });
});

describe("documents that are not XML in parseGmlStream", () => {
  it("gives the documents before one that is cut off", async () => {
    const xml = collection(member("a") + member("b") + member("c")).slice(0, -40);
    const { before, error } = await untilError(parseGmlStream([xml], adapter, EACH));
    expect(ids(before)).toEqual(["a", "b"]);
    expect(error).toBeInstanceOf(XmlParseError);
  });

  it("says where the part of an error begins", async () => {
    const xml = collection(`\n${member("a")}\n${member("b", "<app:x></app:y>")}`);
    const { before, error } = await untilError(parseGmlStream([xml], adapter, EACH));
    expect(ids(before)).toEqual(["a"]);
    expect(error).toBeInstanceOf(XmlParseError);
    expect(String(error)).toMatch(/begins at line 3, column 1/);
  });
});

describe("parseGmlStream of each version", () => {
  it("reads documents as its version", async () => {
    const [first] = await all(gml2.parseGmlStream([ROAD_2], adapter));
    expect(first).toStrictEqual(gml2.parseGml(ROAD_2, adapter));
    const in31 = await all(gml31.parseGmlStream([ROADS_32], adapter));
    expect(in31).toStrictEqual([gml31.parseGml(ROADS_32, adapter)]);
    const documents = await all(gml32.parseGmlStream([ROADS_32], adapter, EACH));
    expect(documents.map(({ version }) => version)).toEqual(["3.2", "3.2"]);
  });

  it("has the types of its version", () => {
    expectTypeOf(gml32.parseGmlStream).returns.toEqualTypeOf<
      AsyncGenerator<Gml32Document, void, undefined>
    >();
    expectTypeOf(parseGmlStream).returns.toEqualTypeOf<
      AsyncGenerator<GmlDocument, void, undefined>
    >();
  });
});
