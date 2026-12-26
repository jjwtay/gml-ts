import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as gml2 from "../src/gml2.js";
import * as gml31 from "../src/gml31.js";
import * as gml32 from "../src/gml32.js";
import {
  parseGml,
  type ParseGmlOptions,
  type ServiceException,
  ServiceExceptionError,
} from "../src/index.js";

const OWS = "http://www.opengis.net/ows/1.1";

const report = (content: string, namespace = OWS) =>
  `<ows:ExceptionReport xmlns:ows="${namespace}" version="2.0.0">${content}</ows:ExceptionReport>`;

const BAD_TYPE = report(
  '<ows:Exception exceptionCode="InvalidParameterValue" locator="typeNames"><ows:ExceptionText>bad type</ows:ExceptionText></ows:Exception>',
);

function thrownBy(read: () => unknown): ServiceExceptionError {
  try {
    read();
  } catch (error) {
    if (error instanceof ServiceExceptionError) {
      return error;
    }
    throw error;
  }
  throw new Error("nothing was thrown");
}

const errorOf = (xml: string, options?: ParseGmlOptions) =>
  thrownBy(() => parseGml(xml, adapter, options));

describe("parseGml with the error report of a service", () => {
  it("throws what the service says", () => {
    const error = errorOf(BAD_TYPE);
    expect(error.name).toBe("ServiceExceptionError");
    expect(error.message).toBe(
      "the service reports an error: InvalidParameterValue (typeNames): bad type",
    );
    expect(error.exceptions).toEqual([
      { code: "InvalidParameterValue", locator: "typeNames", texts: ["bad type"] },
    ]);
  });

  it.each(["http://www.opengis.net/ows", OWS, "http://www.opengis.net/ows/2.0"])(
    "knows the reports of %s",
    (namespace) => {
      const xml = report('<ows:Exception exceptionCode="NoApplicableCode"/>', namespace);
      expect(errorOf(xml).exceptions).toEqual([{ code: "NoApplicableCode", texts: [] }]);
    },
  );

  it.each([' xmlns="http://www.opengis.net/ogc"', ""])(
    "knows the reports of WFS 1.0, with the namespace%s",
    (namespace) => {
      const error = errorOf(
        `<ServiceExceptionReport version="1.2.0"${namespace}><ServiceException code="Bad" locator="q"><![CDATA[\n a < b \n]]></ServiceException><ServiceException>second</ServiceException></ServiceExceptionReport>`,
      );
      expect(error.exceptions).toEqual([
        { code: "Bad", locator: "q", texts: ["a < b"] },
        { texts: ["second"] },
      ]);
      expect(error.message).toBe("the service reports an error: Bad (q): a < b; second");
    },
  );

  it("has every exception and every text, also that in other elements", () => {
    const error = errorOf(
      report(
        '<ows:Exception exceptionCode="A"><ows:ExceptionText>one</ows:ExceptionText><ows:ExceptionText> two <b>three</b></ows:ExceptionText></ows:Exception><ows:Exception exceptionCode="B"/>',
      ),
    );
    expect(error.exceptions).toEqual([
      { code: "A", texts: ["one", "two three"] },
      { code: "B", texts: [] },
    ]);
    expect(error.message).toBe("the service reports an error: A: one, two three; B");
  });

  it("has the text of an exception that is not in an element for it", () => {
    // As https://data.geopf.fr/wmts writes it, which also leaves out the version.
    const error = errorOf(
      `<ExceptionReport xmlns="${OWS}"><Exception exceptionCode="InvalidParameterValue" >Layer NOPE unknown</Exception></ExceptionReport>`,
    );
    expect(error.exceptions).toEqual([
      { code: "InvalidParameterValue", texts: ["Layer NOPE unknown"] },
    ]);
    expect(error.message).toBe(
      "the service reports an error: InvalidParameterValue: Layer NOPE unknown",
    );
  });

  it("throws for a report without exceptions", () => {
    const error = errorOf(report(""));
    expect(error.exceptions).toEqual([]);
    expect(error.message).toBe("the service reports an error");
  });

  it("throws with a version, and when errors are reported", () => {
    expect(errorOf(BAD_TYPE, { version: "2" }).exceptions).toHaveLength(1);
    expect(errorOf(BAD_TYPE, { errors: "report", onReport: () => {} }).exceptions).toHaveLength(1);
  });

  it.each([
    ["gml2", gml2],
    ["gml31", gml31],
    ["gml32", gml32],
  ])("throws the same error from the entry point %s", (_name, entry) => {
    expect(thrownBy(() => entry.parseGml(BAD_TYPE, adapter))).toBeInstanceOf(
      entry.ServiceExceptionError,
    );
  });

  it("reads the report as a feature with the option for that", () => {
    const { content } = parseGml(BAD_TYPE, adapter, { serviceExceptions: "feature" });
    expect(content).toMatchObject({ kind: "Feature", name: "ExceptionReport", namespace: OWS });
  });

  it("reads elements of other schemas with the same name as features", () => {
    const { content } = parseGml(report("", "urn:app"), adapter);
    expect(content).toMatchObject({ kind: "Feature", name: "ExceptionReport" });
  });

  it("does not look for reports inside of a document", () => {
    const xml = `<app:Log xmlns:app="urn:app"><app:last>${BAD_TYPE}</app:last></app:Log>`;
    expect(parseGml(xml, adapter).content).toMatchObject({ kind: "Feature", name: "Log" });
  });

  it("has types for the exceptions and the option", () => {
    expectTypeOf<ServiceExceptionError["exceptions"]>().toEqualTypeOf<
      readonly ServiceException[]
    >();
    expectTypeOf<ServiceException>().toEqualTypeOf<{
      readonly code?: string;
      readonly locator?: string;
      readonly texts: readonly string[];
    }>();
    expectTypeOf<ParseGmlOptions["serviceExceptions"]>().toEqualTypeOf<
      "throw" | "feature" | undefined
    >();
  });
});
