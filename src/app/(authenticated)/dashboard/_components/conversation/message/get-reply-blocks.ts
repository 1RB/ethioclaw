import { z } from "zod";
import type { ConnectToolkit } from "~/lib/connect-app";
import {
  briefPublishSchema,
  type BriefPublishInput,
} from "~/server/api/routers/trustclaw/agent/tools/brief-publish.schema";
import { suggestActionSchema } from "~/server/api/routers/trustclaw/agent/tools/suggest-action.schema";
import { splitBubbles } from "~/server/api/routers/conversation/split-bubbles";
import type {
  ThreadFilePart,
  ThreadToolPart,
} from "~/server/api/routers/conversation/thread-message";
import { getConnectionData } from "../../tool-results/connections/schema";
import type { DoneStep } from "../../browser/done-list";
import { getBrowserWork } from "../../browser/get-browser-work";
import type { ThreadItem } from "../contract";
import { getSentFile } from "../files/get-sent-file";
import { groupSentFiles } from "../files/group-sent-files";
import { toToolEntry } from "./to-tool-entry";

/** One thing a reply shows, in order. `key` is unique within the reply. */
export type ReplyBlock = { key: string } & (
  | {
      type: "bubble";
      bubbleKey: string;
      isWide: boolean;
      text: string;
      /** Shown only while one of these approvals is undecided. */
      whilePending: string[] | null;
    }
  | { type: "card"; approvalId: string }
  | { type: "panel"; panelId: string; title: string }
  | { type: "brief"; brief: BriefPublishInput }
  | {
      type: "to_do";
      suggestionId: string | null;
      title: string;
      label: string;
      /** What is asked for when it is tapped. */
      prompt: string;
    }
  | {
      type: "connect";
      connections: Array<{ toolkit: string; redirectUrl: string }>;
    }
  /** The app's own card. `connect` is for links the model asked for. */
  | { type: "connect_card"; toolkit: ConnectToolkit }
  | { type: "files"; files: ThreadFilePart[] }
  /** All that the reply does in the browser, whichever steps it takes. */
  | { type: "browser"; done: DoneStep[] }
  | { type: "receipt"; text: string; isFailed: boolean }
);

const thought = z.object({ thought: z.string().min(1) });
const held = z.object({ approvalId: z.string() });
const crew = z.object({ waitingForApproval: z.array(held) });
const savedPanel = z.object({
  saved: z.literal(true),
  panelId: z.string(),
  title: z.string().catch("Panel"),
});
const savedToDo = z.object({
  saved: z.literal(true),
  suggestionId: z.string().nullable().catch(null),
});

function getApprovalIds({ toolName, output }: ThreadToolPart): string[] {
  if (toolName === "delegate") {
    const parsed = crew.safeParse(output);
    return parsed.success
      ? parsed.data.waitingForApproval.map(({ approvalId }) => approvalId)
      : [];
  }
  const parsed = held.safeParse(output);
  return parsed.success ? [parsed.data.approvalId] : [];
}

/** What a call leaves in the thread to see or act on. */
function getToolBlocks(part: ThreadToolPart): ReplyBlock[] {
  const { toolCallId: key, toolName, input, output, state } = part;
  if (state !== "output-available" || !output) return [];

  const approvalIds = getApprovalIds(part);
  if (approvalIds.length > 0) {
    return approvalIds.map((approvalId) => ({
      key: `card-${approvalId}`,
      type: "card",
      approvalId,
    }));
  }

  switch (toolName) {
    case "panel_save": {
      const panel = savedPanel.safeParse(output);
      return panel.success ? [{ key, type: "panel", ...panel.data }] : [];
    }
    case "brief_publish": {
      const brief = briefPublishSchema.safeParse(input);
      return brief.success ? [{ key, type: "brief", brief: brief.data }] : [];
    }
    case "suggest_action": {
      const toDo = suggestActionSchema.safeParse(input);
      const saved = savedToDo.safeParse(output);
      if (!toDo.success || !saved.success) return [];
      const { title, actionLabel: label, prompt } = toDo.data;
      const { suggestionId } = saved.data;
      return [{ key, type: "to_do", suggestionId, title, label, prompt }];
    }
  }

  const connections = Object.entries(
    getConnectionData(toToolEntry(part, false))?.results ?? {},
  ).flatMap(([toolkit, { redirect_url }]) =>
    redirect_url ? [{ toolkit, redirectUrl: redirect_url }] : [],
  );
  return connections.length > 0 ? [{ key, type: "connect", connections }] : [];
}

function createReplyBlocks({
  parts,
  record,
  runStatus,
}: ThreadItem): ReplyBlock[] {
  const bubbles = splitBubbles(parts);
  // The note under a reply that was cut off lists what it did.
  const isCutOff = runStatus === "stopped" || runStatus === "failed";
  const done = isCutOff ? [] : (record?.done ?? []);
  const receipts = [
    ...done.map((entry) => ({ ...entry, isFailed: false })),
    ...(record?.failed.map((entry) => ({ ...entry, isFailed: true })) ?? []),
  ].filter(({ approvalId }) => approvalId === null);
  const toReceipt = (
    { text, toolCallId, isFailed }: (typeof receipts)[number],
    i: number,
  ): ReplyBlock => ({
    key: `receipt-${toolCallId}-${i}`,
    type: "receipt",
    text,
    isFailed,
  });

  const work = getBrowserWork(parts);
  const isInBrowser = ({ toolCallId }: { toolCallId: string }) =>
    work?.callIds.includes(toolCallId) ?? false;
  const browserBlock: ReplyBlock = {
    key: "browser",
    type: "browser",
    done: receipts.filter(isInBrowser).map(({ toolCallId, text, isFailed }) => {
      const input = parts.find(
        (part) =>
          part.type === "dynamic-tool" && part.toolCallId === toolCallId,
      );
      // What it was for says more than which button it was
      const purpose =
        input?.type === "dynamic-tool" && thought.safeParse(input.input).data;
      return { text: purpose ? purpose.thought : text, isFailed };
    }),
  };

  const files = groupSentFiles(parts);
  const getPartBlocks = (
    part: (typeof parts)[number],
    index: number,
  ): ReplyBlock[] => {
    if (part.type === "text") {
      return bubbles
        .filter(({ partIndex }) => partIndex === index)
        .map(({ key, kind, text }) => ({
          key,
          type: "bubble",
          bubbleKey: key,
          isWide: kind === "wide",
          text,
          whilePending: part.whilePending ?? null,
        }));
    }
    if (part.type === "connect_card") {
      return [{ key: `connect-${part.toolkit}-${index}`, ...part }];
    }
    if (part.type !== "dynamic-tool") return [];
    const sent = files.get(index);
    if (sent) return [{ key: part.toolCallId, type: "files", files: sent }];
    if (getSentFile(part)) return [];
    const shown = getToolBlocks(part);
    // A card of its own says what was done. A crew member's cards are only part of it.
    if (shown.length > 0 && part.toolName !== "delegate") return shown;
    return [
      ...shown,
      ...receipts
        .filter(({ toolCallId }) => toolCallId === part.toolCallId)
        .filter((entry) => !isInBrowser(entry))
        .map(toReceipt),
    ];
  };
  const blocks = parts.flatMap((part, index) => [
    ...(index === work?.index ? [browserBlock] : []),
    ...getPartBlocks(part, index),
  ]);

  const known = new Set(
    parts.flatMap((part) =>
      part.type === "dynamic-tool" ? [part.toolCallId] : [],
    ),
  );
  return [
    ...blocks,
    ...receipts
      .filter(({ toolCallId }) => !known.has(toolCallId))
      .map(toReceipt),
  ];
}

const cache = new WeakMap<ThreadItem, ReplyBlock[]>();

/** Everything a reply could show. The thread leaves out what is shown elsewhere. */
export function getReplyBlocks(message: ThreadItem): ReplyBlock[] {
  let blocks = cache.get(message);
  if (!blocks) {
    blocks = createReplyBlocks(message);
    cache.set(message, blocks);
  }
  return blocks;
}
