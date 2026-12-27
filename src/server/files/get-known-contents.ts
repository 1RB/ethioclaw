import { db } from "~/server/clients/db";
import type { StoredContent } from "./get-content";

type Known = Map<string, StoredContent["content"]>;

/** What was read in files before, by their id. Files it isn't known of are missing. */
export async function getKnownContents(
  instanceId: string,
  fileIds: string[],
): Promise<Known> {
  const known: Known = new Map();
  if (fileIds.length === 0) return known;
  const rows = await db.storedFile.findMany({
    where: { instanceId, id: { in: fileIds }, status: "ready" },
    select: { id: true, extracted: true, pages: true },
  });
  for (const { id, extracted, pages } of rows) {
    if (extracted) known.set(id, { type: "text", text: extracted });
    else if (pages) known.set(id, { type: "pdf", pages });
  }
  return known;
}
