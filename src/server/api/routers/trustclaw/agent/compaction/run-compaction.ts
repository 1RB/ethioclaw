// Adapted from pi-mono: packages/coding-agent/src/core/compaction/compaction.ts:376-438 (cut point algorithm)
// Adaptive chunking / staged summarization from openclaw: src/agents/compaction.ts:110-129, 244-305
// Fallback chain from openclaw: src/agents/compaction.ts:176-242, without its last step
import { generateText, type FinishReason } from "ai";
import { db } from "~/server/clients/db";
import { resolveModel } from "~/server/clients/ai-model";
import type { AiBudget } from "../../ai-limit/ai-budget";
import type { ReconstructedMessage } from "../types";
import { estimateMessageTokens } from "../context/token-estimation";
import {
  COMPACTION_SYSTEM_PROMPT,
  INITIAL_SUMMARIZATION_PROMPT,
  UPDATE_SUMMARIZATION_PROMPT,
  MERGE_SUMMARIES_PROMPT,
  serializeMessages,
  buildToolFailuresSuffix,
} from "./prompts";
import { sanitizeString } from "../context/build-context";

/** One stored row with the messages it is to the model. */
export interface CompactionEntry {
  createdAt: Date;
  messages: ReconstructedMessage[];
}

interface CompactionParams {
  instanceId: string;
  modelId: string;
  budget: AiBudget;
  /** Oldest first. */
  entries: CompactionEntry[];
  keepRecentTokens: number;
  maxKeptRows: number;
  previousSummary: string | null;
  compactionCount: number;
}

interface CompactionResult {
  summary: string;
  keptMessageCount: number;
  compactedMessageCount: number;
}

const ADAPTIVE_CHUNK_THRESHOLD = 100_000;
const LARGE_TOOL_RESULT_THRESHOLD = 10_000;
/** What the model thinks counts too, and a summary that is cut off is of no use. */
const MAX_SUMMARY_TOKENS = 16_000;

/**
 * The index of the first row to keep. Only whole rows are cut off, since a row
 * holds calls together with their results. 0 if there is nothing to cut.
 */
export function findCutPoint(
  entries: CompactionEntry[],
  keepRecentTokens: number,
  maxKeptRows: number,
): number {
  const oldestKept = Math.max(0, entries.length - maxKeptRows);
  let tokens = 0;
  for (let i = entries.length - 1; i >= oldestKept; i--) {
    for (const message of entries[i]!.messages) {
      tokens += estimateMessageTokens(message);
    }
    // The newest row stays however long it is.
    if (tokens >= keepRecentTokens) return Math.min(i + 1, entries.length - 1);
  }
  return oldestKept;
}

/** Only a whole text can stand for the messages. */
function requireText({
  text,
  finishReason,
}: {
  text: string;
  finishReason: FinishReason;
}): string {
  if (!text.trim() || finishReason !== "stop") {
    throw new Error(`The model returned no whole summary: ${finishReason}`);
  }
  return text;
}

async function summarize(
  modelId: string,
  budget: AiBudget,
  conversationText: string,
  previousSummary: string | null,
): Promise<string> {
  const model = resolveModel(modelId, budget);

  const safeConversation = sanitizeString(conversationText);
  const safePreviousSummary = previousSummary
    ? sanitizeString(previousSummary)
    : null;

  let prompt: string;
  if (safePreviousSummary) {
    prompt = `<conversation>\n${safeConversation}\n</conversation>\n\n<previous-summary>\n${safePreviousSummary}\n</previous-summary>\n\n${UPDATE_SUMMARIZATION_PROMPT}`;
  } else {
    prompt = `<conversation>\n${safeConversation}\n</conversation>\n\n${INITIAL_SUMMARIZATION_PROMPT}`;
  }

  const result = await generateText({
    model,
    system: COMPACTION_SYSTEM_PROMPT,
    messages: [{ role: "user", content: prompt }],
    maxOutputTokens: MAX_SUMMARY_TOKENS,
  });

  return requireText(result);
}

async function stagedSummarize(
  modelId: string,
  budget: AiBudget,
  messages: ReconstructedMessage[],
  previousSummary: string | null,
): Promise<string> {
  const midpoint = Math.floor(messages.length / 2);
  const firstHalf = messages.slice(0, midpoint);
  const secondHalf = messages.slice(midpoint);

  const firstText = serializeMessages(firstHalf);
  const secondText = serializeMessages(secondHalf);

  const firstSummary = await summarize(
    modelId,
    budget,
    firstText,
    previousSummary,
  );

  const secondSummary = await summarize(
    modelId,
    budget,
    secondText,
    firstSummary,
  );

  const model = resolveModel(modelId, budget);
  const mergeResult = await generateText({
    model,
    system: COMPACTION_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `<summary-1>\n${firstSummary}\n</summary-1>\n\n<summary-2>\n${secondSummary}\n</summary-2>\n\n${MERGE_SUMMARIES_PROMPT}`,
      },
    ],
    maxOutputTokens: MAX_SUMMARY_TOKENS,
  });

  return requireText(mergeResult);
}

function stripLargeToolResults(
  messages: ReconstructedMessage[],
): ReconstructedMessage[] {
  return messages.map((msg) => {
    if (msg.role !== "tool") return msg;
    return {
      ...msg,
      content: msg.content.map((part) => {
        const outputStr = JSON.stringify(part.output);
        if (outputStr.length > LARGE_TOOL_RESULT_THRESHOLD) {
          return {
            ...part,
            output: {
              type: "text" as const,
              value: "[Large tool result omitted]",
            },
          };
        }
        return part;
      }),
    };
  });
}

export async function runCompaction(
  params: CompactionParams,
): Promise<CompactionResult | null> {
  const {
    instanceId,
    modelId,
    budget,
    entries,
    keepRecentTokens,
    maxKeptRows,
    previousSummary,
    compactionCount,
  } = params;

  const cutIndex = findCutPoint(entries, keepRecentTokens, maxKeptRows);
  const firstKept = entries[cutIndex];
  if (cutIndex <= 0 || !firstKept) return null;

  const messagesToCompact = entries
    .slice(0, cutIndex)
    .flatMap(({ messages }) => messages);
  const keptMessageCount = entries.length - cutIndex;

  let summary: string;

  try {
    const conversationText = serializeMessages(messagesToCompact);

    if (conversationText.length > ADAPTIVE_CHUNK_THRESHOLD) {
      summary = await stagedSummarize(
        modelId,
        budget,
        messagesToCompact,
        previousSummary,
      );
    } else {
      summary = await summarize(
        modelId,
        budget,
        conversationText,
        previousSummary,
      );
    }
  } catch {
    try {
      const stripped = stripLargeToolResults(messagesToCompact);
      const strippedText = serializeMessages(stripped);
      summary = await summarize(modelId, budget, strippedText, previousSummary);
    } catch (error) {
      // Nothing is cut off, so nothing is lost. The next run tries again.
      console.error("[agent] summarizing failed:", error);
      return null;
    }
  }

  const failuresSuffix = buildToolFailuresSuffix(messagesToCompact);
  if (failuresSuffix) {
    summary += failuresSuffix;
  }

  const estimatedTokens = Math.ceil(summary.length / 4);

  try {
    await db.composioClawInstance.update({
      where: { id: instanceId, compactionCount },
      data: {
        lastCompactionSummary: summary,
        compactionCount: { increment: 1 },
        // Context is loaded from here on, so what was kept stays word for word.
        lastCompactionAt: firstKept.createdAt,
        tokensAtCompaction: estimatedTokens,
      },
    });
  } catch {
    return null;
  }

  return {
    summary,
    keptMessageCount,
    compactedMessageCount: cutIndex,
  };
}
