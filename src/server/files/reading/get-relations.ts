import { posix } from "node:path";
import { getAttribute, readXml } from "./read-xml";
import type { ZipReader } from "./zip-reader";

/** Which file each id in a part of an Office document stands for. */
export function getRelations(
  zip: ZipReader,
  part: string,
): Map<string, string> {
  const folder = posix.dirname(part);
  const source = zip.readText(`${folder}/_rels/${posix.basename(part)}.rels`);
  const relations = new Map<string, string>();
  for (const piece of readXml(source, zip.time)) {
    if (piece.type !== "open" || piece.name !== "Relationship") continue;
    const id = getAttribute(piece.source, "Id");
    const target = getAttribute(piece.source, "Target");
    if (!id || !target) continue;
    relations.set(
      id,
      target.startsWith("/") ? target.slice(1) : posix.join(folder, target),
    );
  }
  return relations;
}
