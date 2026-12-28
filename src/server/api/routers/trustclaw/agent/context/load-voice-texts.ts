import { db } from "~/server/clients/db";
import type { UserContentPart } from "../types";
import { describeVoice } from "./describe-voice";
import type { FileViews } from "./load-file-views";
import type { ParsedRow } from "./to-model-messages";

/**
 * What they said in voice messages, which a summary needs like what they wrote.
 * Nothing is listened to for it.
 */
export async function loadVoiceTexts(
  instanceId: string,
  rows: ParsedRow[],
): Promise<FileViews> {
  const parts = rows.flatMap(({ parts }) =>
    parts.flatMap((part) =>
      part.type === "file" && part.isVoice ? [part] : [],
    ),
  );
  if (parts.length === 0) return new Map();
  const files = await db.storedFile.findMany({
    where: {
      instanceId,
      id: { in: parts.map(({ fileId }) => fileId) },
      extracted: { not: null },
    },
    select: { id: true, extracted: true },
  });
  const texts = new Map(files.map(({ id, extracted }) => [id, extracted]));
  return new Map(
    parts.flatMap((part): [string, UserContentPart[]][] => {
      const text = texts.get(part.fileId);
      return text
        ? [[part.fileId, [{ type: "text", text: describeVoice(part, text) }]]]
        : [];
    }),
  );
}
