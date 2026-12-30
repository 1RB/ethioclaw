import { db } from "~/server/clients/db";
import type { GateContext } from "../approvals/gate-context";
import { loadOwnMessages } from "../approvals/load-own-messages";
import { parseNoteReason } from "../conversation/note-reason.schema";
import { getWrittenText } from "../get-written-text";
import { storedContent } from "../stored-content.schema";

const MAX_BEFORE = 4;
const MAX_CONTINUED = 3;

export interface Wish {
  /** What the user wrote or said in this turn. */
  messages: { text: string; repliesTo: string | null }[];
  /** What was said right before, to know what "the second one" is. */
  before: { from: "user" | "assistant"; text: string }[];
}

/** After "Keep going", their words are those of the reply that ended early. */
async function loadWords(
  target: Pick<GateContext, "instanceId" | "replyId">,
  attempts = MAX_CONTINUED,
): ReturnType<typeof loadOwnMessages> {
  const own = await loadOwnMessages(target);
  if (own.length > 0 || attempts === 0) return own;
  const notes = await db.message.findMany({
    where: {
      instanceId: target.instanceId,
      messageType: "note",
      answeredById: target.replyId,
    },
    select: { contextNote: true },
  });
  for (const { contextNote } of notes) {
    const reason = parseNoteReason(contextNote);
    if (reason?.type === "keep_going") {
      return loadWords({ ...target, replyId: reason.replyId }, attempts - 1);
    }
  }
  return own;
}

/** The user's own words of this turn. Null if there are none. */
export async function findWish({
  instanceId,
  replyId,
}: Pick<GateContext, "instanceId" | "replyId">): Promise<Wish | null> {
  const own = await loadWords({ instanceId, replyId });
  const first = own[0];
  if (!first) return null;

  const voiceIds = own.flatMap(({ parts }) =>
    parts.flatMap((part) =>
      part.type === "file" && part.isVoice ? [part.fileId] : [],
    ),
  );
  const [voices, rows] = await Promise.all([
    voiceIds.length === 0
      ? []
      : db.storedFile.findMany({
          where: { instanceId, id: { in: voiceIds } },
          select: { id: true, extracted: true },
        }),
    db.message.findMany({
      where: {
        instanceId,
        messageType: "regular",
        id: { not: replyId },
        // A scheduled reply joins the thread once it is finished.
        runStatus: { not: "running" },
        replacedAt: null,
        deletedAt: null,
        contextNote: null,
        createdAt: { lt: first.createdAt },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: MAX_BEFORE,
      select: { role: true, content: true },
    }),
  ]);
  const said = new Map(voices.map(({ id, extracted }) => [id, extracted]));

  const messages = own.flatMap(({ parts, quotedText }) => {
    const spoken = parts.flatMap((part) =>
      part.type === "file" && part.isVoice ? (said.get(part.fileId) ?? []) : [],
    );
    const text = [getWrittenText(parts), ...spoken].filter(Boolean).join("\n");
    return text ? [{ text, repliesTo: quotedText }] : [];
  });
  if (messages.length === 0) return null;
  return {
    messages,
    before: rows.reverse().flatMap(({ role, content }) => {
      const text = getWrittenText(storedContent.parse(content));
      return text
        ? [
            {
              from:
                role === "user" ? ("user" as const) : ("assistant" as const),
              text,
            },
          ]
        : [];
    }),
  };
}
