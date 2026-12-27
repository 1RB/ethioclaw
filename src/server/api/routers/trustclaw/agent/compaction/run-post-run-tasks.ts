import { db } from "~/server/clients/db";
import { AiBudget } from "../../ai-limit/ai-budget";
import { CONTEXT_WINDOW } from "../context/context-window";
import { loadVoiceTexts } from "../context/load-voice-texts";
import { loadContextFacts } from "../context/load-context-facts";
import { loadContextRows } from "../context/load-context-rows";
import { toModelMessages } from "../context/to-model-messages";
import {
  DEFAULT_COMPACTION_SETTINGS,
  shouldCompact,
  shouldFlushMemory,
} from "../context/token-estimation";
import { getStaleCutoff } from "../run-status";
import { storedContent } from "../stored-content.schema";
import { runMemoryFlush } from "./memory-flush";
import { runCompaction } from "./run-compaction";

/** Below the number of rows that context is loaded from, so none go missing. */
const MAX_ROWS = 150;
const KEEP_ROWS = 60;
const LOAD_LIMIT = 1_000;

/**
 * Saves memories and summarizes older messages once the conversation is nearly
 * too long for the model, or has very many rows. Await it after the run was
 * released: the host may end the process as soon as nothing is awaited.
 */
export async function runPostRunTasks(
  instanceId: string,
  contextTokens: number,
): Promise<void> {
  try {
    const instance = await db.composioClawInstance.findUniqueOrThrow({
      where: { id: instanceId },
      select: {
        userId: true,
        anthropicModel: true,
        compactionCount: true,
        memoryFlushCount: true,
        lastCompactionSummary: true,
        lastCompactionAt: true,
      },
    });
    const {
      anthropicModel: modelId,
      compactionCount,
      lastCompactionAt,
    } = instance;
    const settings = {
      contextWindow: CONTEXT_WINDOW,
      ...DEFAULT_COMPACTION_SETTINGS,
    };

    const rowCount = await db.message.count({
      where: {
        instanceId,
        messageType: { in: ["regular", "note", "action_result"] },
        replacedAt: null,
        ...(lastCompactionAt && { createdAt: { gte: lastCompactionAt } }),
      },
    });
    const hasTooManyRows = rowCount > MAX_ROWS;
    const mustCompact =
      hasTooManyRows || shouldCompact(contextTokens, settings);
    const mustFlush =
      (hasTooManyRows && instance.memoryFlushCount <= compactionCount) ||
      shouldFlushMemory(
        contextTokens,
        settings,
        compactionCount,
        instance.memoryFlushCount,
      );
    if (!mustCompact && !mustFlush) return;
    const budget = new AiBudget(instance.userId);
    if (await budget.check()) return;

    // A summary up to here would leave out what is being worked on. The run that
    // does so gets here too.
    const open = await db.message.findFirst({
      where: {
        instanceId,
        OR: [
          { needsReply: true },
          { runStatus: "running", heartbeatAt: { gte: getStaleCutoff() } },
        ],
      },
      select: { id: true },
    });
    if (open) return;

    const rows = (
      await loadContextRows({
        instanceId,
        lastCompactionAt,
        reader: { type: "compaction" },
        limit: LOAD_LIMIT,
      })
    ).map((row) => ({ row, parts: storedContent.parse(row.content) }));
    // Only named, since a summary can't look at them.
    const files = await loadVoiceTexts(instanceId, rows);
    const facts = await loadContextFacts(instanceId, rows, new Set(), files);
    const entries = rows.map((row) => ({
      createdAt: row.row.createdAt,
      messages: toModelMessages([row], facts),
    }));

    if (mustFlush) {
      await runMemoryFlush({
        instanceId,
        modelId,
        budget,
        messages: entries.flatMap(({ messages }) => messages),
        compactionCount,
      });
    }
    if (mustCompact) {
      await runCompaction({
        instanceId,
        modelId,
        budget,
        entries,
        keepRecentTokens: settings.keepRecentTokens,
        maxKeptRows: KEEP_ROWS,
        previousSummary: instance.lastCompactionSummary,
        compactionCount,
      });
    }
  } catch (error) {
    // The next run tries again.
    console.error("[agent] compaction failed:", error);
  }
}
