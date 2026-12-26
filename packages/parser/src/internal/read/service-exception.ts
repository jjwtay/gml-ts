/** Reads the report that a service sends in place of GML when something went wrong. */
import { getChildren, isXmlText } from "@xmlez/adapter";
import type { XmlElement } from "@xmlez/adapter";

import { isOws, OGC_NAMESPACE } from "../namespaces.js";
import type { ServiceException } from "../service-exception.js";
import { type Aliases, attributesOf, type Located, locateChildren } from "./element.js";

/** All text in an element, also that in the elements in it. */
function allText(element: XmlElement): string {
  return getChildren(element)
    .map((node) => (isXmlText(node) ? node["#text"] : allText(node)))
    .join("");
}

function exceptionOf(
  located: Located,
  codeName: string,
  texts: readonly Located[],
  aliases: Aliases,
): ServiceException {
  const { [codeName]: code, locator } = attributesOf(located, aliases);
  return {
    ...(code === undefined ? {} : { code }),
    ...(locator === undefined ? {} : { locator }),
    texts: texts.map(({ element }) => allText(element).trim()).filter((text) => text !== ""),
  };
}

/** The exceptions in `root`, or `undefined` when it is not the report of a service. */
export function serviceExceptionsOf(
  root: Located,
  aliases: Aliases,
): readonly ServiceException[] | undefined {
  const { name, namespace } = root;
  const named = (parent: Located, child: string): Located[] =>
    locateChildren(parent, aliases).filter((located) => located.name === child);
  if (name === "ExceptionReport" && isOws(namespace)) {
    return named(root, "Exception").map((exception) => {
      const texts = named(exception, "ExceptionText");
      // Some services write the text right in the exception.
      return exceptionOf(
        exception,
        "exceptionCode",
        texts.length > 0 ? texts : [exception],
        aliases,
      );
    });
  }
  // Of WFS 1.0. Some services leave out the namespace.
  if (name === "ServiceExceptionReport" && (namespace === OGC_NAMESPACE || namespace === "")) {
    return named(root, "ServiceException").map((exception) =>
      exceptionOf(exception, "code", [exception], aliases),
    );
  }
  return undefined;
}
