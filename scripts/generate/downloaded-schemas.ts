/**
 * Schemas that do not say that a copy may be kept in this repository. They are
 * downloaded from their publisher when the types are generated, and kept in a
 * cache that is not committed. The SHA-256 of each is pinned, so that the
 * generated code cannot change because the publisher changed the file.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { vendoredSchemaPath } from "./vendored-schemas.ts";

/** The SHA-256 of each downloaded schema, by its URL as a target or an import spells it. */
export const DOWNLOADED_SCHEMAS: Readonly<Record<string, string>> = {
  // ISO 19139 metadata, which GML 3.2 imports. The files state no terms.
  "http://schemas.opengis.net/iso/19139/20070417/gco/basicTypes.xsd":
    "5ac7545eedc0ebea9ee2788197ffc54eb32797cfde015239f33400f8527ff7f4",
  "http://schemas.opengis.net/iso/19139/20070417/gco/gco.xsd":
    "bc3ea300204f6b99e696976aeb32207d604295f8e4c1d397cf5bb7b9e59bdabf",
  "http://schemas.opengis.net/iso/19139/20070417/gco/gcoBase.xsd":
    "bc6ef613238a37d0cfcdcbb43df751de7c81ebe46e67b185bae477f530b3f9ab",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/applicationSchema.xsd":
    "bd5b9f294f42dbe0d78e7f760fae008fb061c8a23d6c45b34bef0bf1427b1ed5",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/citation.xsd":
    "dfdef7355c21e8780cb3d50b28dd6d4c556ef83a1082c3059fffe41e357ba97d",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/constraints.xsd":
    "b1f9c2971bbd1bf641f23a82ec87c0728bc19446b86ad490b5d3e917b096193e",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/content.xsd":
    "e2c31ad9e56c6682f137b200db430b11ea89ee667379615c6498c4267c129eda",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/dataQuality.xsd":
    "a1c97293e7966bf67ad4635894a5479c3e3f7044ad6253d3e87b74b3c34739cb",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/distribution.xsd":
    "1759a0d820644e07ed442b8385a87585cf62c68a7a257dcff109fb469109bb28",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/extent.xsd":
    "a1e35e7730774fd7c4229699ade5cd29a8449997452d6a017f8a797f2a0a8c41",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/freeText.xsd":
    "79fcacb8fe5d0000fce05bef5e6430c61af9c151edf50542de4f4d90f4d1d306",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/gmd.xsd":
    "62c01b7ac3a6d283a2ea4ac72891bc1b912ff43016367b8df30ec7a8dfa583b1",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/identification.xsd":
    "a9cbc54f0774b804a7e49e0713502d49ed051e2ad43d138b7ba840b7868ea937",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/maintenance.xsd":
    "49e16597d6ce1bf039db46ac6d4c0069b2c6297bfc8da3fdb28a4d2e717766f9",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/metadataApplication.xsd":
    "215e4f0e39b73c98c30e2c799b3c47448b420b481bed91087f983faf42074b6c",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/metadataEntity.xsd":
    "e780e56e534c58140df94625293f535827b966a662b01014802288c349f31a3a",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/metadataExtension.xsd":
    "2a59d200fbd0cf1229f908fa5ddfee71c7b2be273d6f2d9402e386390e2d1012",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/portrayalCatalogue.xsd":
    "e8b1086c78ef4474be9091839d3fa9aee3d9481c465fe5aa4372e2e2d3c2090a",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/referenceSystem.xsd":
    "320bf5301f0fc40fc028a5428133ee66ed2b5b99ea5b74544ebf0642a1083f06",
  "http://schemas.opengis.net/iso/19139/20070417/gmd/spatialRepresentation.xsd":
    "3e4d2886b7816e1bc67fa23d82201e473162c5110aa6e6bd34478ad606c0b73c",
  "http://schemas.opengis.net/iso/19139/20070417/gsr/gsr.xsd":
    "5066cfe4d0488b89cf7a15a990cd2e05f3dcdbb11c95df1ec73a1e714101161d",
  "http://schemas.opengis.net/iso/19139/20070417/gsr/spatialReferencing.xsd":
    "19dcdbf1fcc296598dd5def55338bdf604e2ddd62358f7a3a9caa62bd7a6833b",
  "http://schemas.opengis.net/iso/19139/20070417/gss/geometry.xsd":
    "fabf3df4d5d7098944494e4932426e4bfd7d56d73ac535edfcf5ef67292ad767",
  "http://schemas.opengis.net/iso/19139/20070417/gss/gss.xsd":
    "1cb5492d7cb110ced0d46e8bc858dc3b340e1350b0b16f99772318c7df4d3906",
  "http://schemas.opengis.net/iso/19139/20070417/gts/gts.xsd":
    "bef7c0ed6e63cd2be4b54defe994125783491a4a750c675cd28ca01382c9b273",
  "http://schemas.opengis.net/iso/19139/20070417/gts/temporalObjects.xsd":
    "22d2c593d31cd6c91e245bebd44240bd89046cc45c8e7f3a79b22442d9ee2595",
  // "Copyright: 1998-2001 W3C (MIT, INRIA, Keio), All Rights Reserved."
  "http://schemas.opengis.net/gml/3.1.1/smil/smil20-language.xsd":
    "71a6af850b0701b34c594ba749ed42ce621cf669b3cb0ec339ce9dd254314787",
  "http://schemas.opengis.net/gml/3.1.1/smil/smil20.xsd":
    "3e5224ef365247c202680e64d8e7bba4882697bc38442bbb883a8dd12cb86315",
  // XLink and the xml: attributes, of the W3C. The files state no terms.
  "http://www.w3.org/1999/xlink.xsd":
    "c3dbbaa28b884377ecd4a6c49d1f12566d8227cb0dce8ced10c0f66f8fa266e3",
  "http://www.w3.org/2001/xml.xsd":
    "61960fb3131e38022caad5360e2f33a3382578ab3c80cd58bd74320ede61b20c",
};

const TIMEOUT_MS = 30_000;

function hashOf(content: Buffer): string {
  return createHash("sha256").update(content).digest("hex");
}

async function readIfPresent(file: string): Promise<Buffer | undefined> {
  try {
    return await readFile(file);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return undefined;
    }
    throw error;
  }
}

async function get(location: string, download: typeof fetch): Promise<Buffer> {
  try {
    const response = await download(location, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return Buffer.from(await response.arrayBuffer());
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not download ${location}: ${reason}`, { cause: error });
  }
}

/**
 * The schema at the URL `location`, from `cacheDir` when it is there and
 * otherwise downloaded into it. Throws when the file does not have the hash
 * `sha256`.
 */
export async function downloadedSchema(
  location: string,
  sha256: string,
  cacheDir: string,
  download: typeof fetch = fetch,
): Promise<string> {
  const file = vendoredSchemaPath(location, cacheDir);
  const cached = await readIfPresent(file);
  if (cached !== undefined && hashOf(cached) === sha256) {
    return cached.toString("utf8");
  }
  const content = await get(location, download);
  const actual = hashOf(content);
  if (actual !== sha256) {
    throw new Error(`${location} has changed: expected SHA-256 ${sha256}, got ${actual}`);
  }
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
  return content.toString("utf8");
}

/** Where the downloaded schemas are kept. */
export function schemaCacheDir(root: string): string {
  return path.join(root, "node_modules/.cache/gml-ts-schemas");
}

/** Downloads every schema of {@link DOWNLOADED_SCHEMAS} that is not in the cache. */
export async function downloadSchemas(root: string): Promise<void> {
  await Promise.all(
    Object.entries(DOWNLOADED_SCHEMAS).map(([location, sha256]) =>
      downloadedSchema(location, sha256, schemaCacheDir(root)),
    ),
  );
}
