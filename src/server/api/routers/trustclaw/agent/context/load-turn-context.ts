import { db } from "~/server/clients/db";
import { COMPACTION_SUMMARY_PREFIX } from "../compaction/prompts";
import type { SeenReaction, TakenTurn } from "../conversation/take-turn";
import { storedContent } from "../stored-content.schema";
import type { ReconstructedMessage } from "../types";
import { appNote } from "./app-note";
import type { AiBudget } from "../../ai-limit/ai-budget";
import { sanitizeString } from "./build-context";
import { getBubbleText } from "./get-bubble-text";
import { loadFileViews } from "./load-file-views";
import { loadContextFacts } from "./load-context-facts";
import {
  loadContextRows,
  type ContextReader,
  type ContextRow,
} from "./load-context-rows";
import {
  mergeUserMessages,
  toModelMessages,
  type ParsedRow,
} from "./to-model-messages";

const MAX_QUERY_CHARS = 8_000;

export interface InstanceContext {
  instanceId: string;
  lastCompactionAt: Date | null;
  lastCompactionSummary: string | null;
}

function parseRows(rows: ContextRow[]): ParsedRow[] {
  return rows.map((row) => ({ row, parts: storedContent.parse(row.content) }));
}

function withSummary(
  messages: ReconstructedMessage[],
  summary: string | null,
): ReconstructedMessage[] {
  return summary
    ? [
        {
          role: "user",
          content: sanitizeString(
            `${COMPACTION_SUMMARY_PREFIX}\n\n<summary>\n${summary}\n</summary>`,
          ),
        },
        ...messages,
      ]
    : messages;
}

async function load(
  { instanceId, lastCompactionAt }: InstanceContext,
  reader: ContextReader,
  openIds: Set<string>,
  budget: AiBudget,
) {
  const rows = parseRows(
    await loadContextRows({ instanceId, lastCompactionAt, reader }),
  );
  const files = await loadFileViews({ instanceId, rows, openIds, budget });
  return {
    rows,
    facts: await loadContextFacts(instanceId, rows, openIds, files),
  };
}

async function describeReactions(
  instanceId: string,
  reactions: SeenReaction[],
): Promise<string[]> {
  if (reactions.length === 0) return [];
  const messages = await db.message.findMany({
    where: { instanceId, id: { in: reactions.map((r) => r.messageId) } },
    select: { id: true, content: true },
  });
  return reactions.flatMap(({ messageId, bubbleKey, emoji }) => {
    const message = messages.find(({ id }) => id === messageId);
    if (!message) return [];
    const text = getBubbleText(storedContent.parse(message.content), bubbleKey);
    return [
      `Since your last reply they reacted ${emoji} to your message: "${text}". It needs no answer of its own.`,
    ];
  });
}

/**
 * The conversation as the model sees it when it answers a turn. The messages it
 * answers come last, except those an earlier reply of the turn has already
 * worked on: with what was done before the request, it could be done again.
 */
export async function loadTurnContext(
  instance: InstanceContext,
  turn: TakenTurn,
  budget: AiBudget,
): Promise<{
  messages: ReconstructedMessage[];
  /** What they wrote in this turn, to look up in memory. */
  query: string;
}> {
  const { instanceId, lastCompactionSummary } = instance;
  const openIds = new Set(turn.messages.map(({ id }) => id));
  const { rows, facts } = await load(
    instance,
    {
      type: "turn",
      replyId: turn.replyId,
      createdAt: turn.createdAt,
      messageIds: [...openIds],
    },
    openIds,
    budget,
  );

  const lastReply = rows
    .map(
      ({ row }) =>
        row.role === "assistant" &&
        row.messageType === "regular" &&
        row.turnId === turn.turnId,
    )
    .lastIndexOf(true);
  const isNew = ({ row }: ParsedRow, index: number) =>
    openIds.has(row.id) && index > lastReply;
  const history = rows.filter((row, index) => !isNew(row, index));
  const added = rows.filter(isNew);
  const isStillOpen = history.some(({ row }) => openIds.has(row.id));

  const extra = [
    ...(await describeReactions(instanceId, turn.reactions)),
    ...(isStillOpen
      ? [
          "Your last reply ended before it was finished. The messages before it are still open: answer them together with anything new here. Don't repeat what was done.",
        ]
      : []),
  ];
  const notes: ReconstructedMessage[] =
    extra.length > 0 || added.length === 0
      ? [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: appNote(sanitizeString(extra.join("\n") || "Go on.")),
              },
            ],
          },
        ]
      : [];
  const query = rows
    .filter(
      ({ row }) =>
        row.role === "user" &&
        row.messageType === "regular" &&
        row.turnId === turn.turnId &&
        !row.deletedAt,
    )
    .flatMap(({ parts }) =>
      parts.flatMap((part) => (part.type === "text" ? [part.text] : [])),
    )
    .join("\n")
    .slice(0, MAX_QUERY_CHARS);
  return {
    messages: mergeUserMessages(
      withSummary(
        [...toModelMessages([...history, ...added], facts), ...notes],
        lastCompactionSummary,
      ),
    ),
    query,
  };
}

/** The conversation as a scheduled run sees it, followed by its task. */
export async function loadScheduledContext(
  instance: InstanceContext,
  { replyId, prompt }: { replyId: string; prompt: string },
  budget: AiBudget,
): Promise<ReconstructedMessage[]> {
  const { rows, facts } = await load(
    instance,
    { type: "scheduled", replyId },
    new Set(),
    budget,
  );
  return [
    ...withSummary(
      toModelMessages(rows, facts),
      instance.lastCompactionSummary,
    ),
    // Apart from the conversation, so that nothing in there reads as part of it.
    { role: "user", content: sanitizeString(prompt) },
  ];
}
