/** The error of a service that answers with a report of what went wrong in place of GML. */

/** One of the errors that a service reports. */
export interface ServiceException {
  /** What kind of error it is, such as `"InvalidParameterValue"`. */
  readonly code?: string;
  /** Where in the request it is, such as the name of a parameter. */
  readonly locator?: string;
  /** What the service says about it, the most important first. There can be nothing. */
  readonly texts: readonly string[];
}

function described({ code, locator, texts }: ServiceException): string {
  const place = locator === undefined ? "" : `(${locator})`;
  const source = [code ?? "", place].filter((part) => part !== "").join(" ");
  return [source, texts.join(", ")].filter((part) => part !== "").join(": ");
}

/**
 * Thrown for a document that is the error report of a service, such as an
 * `<ows:ExceptionReport>`, and not GML. A Web Feature Service can send one with
 * the HTTP status 200.
 */
export class ServiceExceptionError extends Error {
  override readonly name: string = "ServiceExceptionError";
  /** The errors in the report, in its order. */
  readonly exceptions: readonly ServiceException[];

  /** @param exceptions - The errors in the report. */
  constructor(exceptions: readonly ServiceException[]) {
    const details = exceptions.map(described).filter((text) => text !== "");
    super(["the service reports an error", details.join("; ")].filter(Boolean).join(": "));
    this.exceptions = exceptions;
  }
}
