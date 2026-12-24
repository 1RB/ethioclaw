import { stepCountIs } from "ai";
import type { SystemModelMessage, ToolLoopAgent, ToolSet } from "ai";
import { db } from "~/server/clients/db";
import { resolveModel } from "~/server/clients/ai-model";
import { createComposioClient } from "~/server/clients/composio";
import { buildSystemPrompt } from "./system-prompt";
import {
  createCustomTools,
  searchMemoriesForContext,
} from "./tools";
import { gateTools } from "./approvals/gate-tools";
import { getContextWindow } from "./context/context-window";
import { pruneContext } from "./context/context-pruning";
import {
  loadContextMessages,
  buildContext,
  runPostResponseTasks,
  sanitizeString,
  deepSanitize,
} from "./context/build-context";
import {
  DEFAULT_COMPACTION_SETTINGS,
  type CompactionSettings,
} from "./context/token-estimation";
import { claimRun, type ClaimedRun } from "./claim-run";
import { RecordedAgent } from "./recorded-agent";
import { RunRecorder } from "./run-recorder";
import type { StoredUserPart } from "./stored-content.schema";
import type { ReconstructedMessage } from "./types";

const MAX_STEPS = 100;

type MessageSource = "web" | "telegram" | "cron";

/**
 * Wraps every tool's execute function to sanitize its return value,
 * replacing lone Unicode surrogates with U+FFFD. Composio tool results
 * (e.g. scraped web pages, email bodies) can contain malformed Unicode
 * that produces invalid JSON when the AI SDK serializes the request
 * body for the Anthropic API.
 */
function sanitizeToolResults(tools: ToolSet): ToolSet {
  const wrapped: ToolSet = {};
  for (const [name, tool] of Object.entries(tools)) {
    if (tool.execute) {
      const originalExecute = tool.execute;
      wrapped[name] = {
        ...tool,
        execute: async (...args: Parameters<typeof originalExecute>) => {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- tool execute returns unknown/any; deepSanitize preserves the shape
          const result = await originalExecute(...args);
          // eslint-disable-next-line @typescript-eslint/no-unsafe-return
          return deepSanitize(result);
        },
      };
    } else {
      wrapped[name] = tool;
    }
  }
  return wrapped;
}

interface PrepareAgentRunParams {
  instanceId: string;
  userMessage: string;
  userContentParts?: StoredUserPart[];
  source: MessageSource;
  userMessageType?: "hidden";
  /** Sending an id that is already recorded retries that message. */
  userMessageId?: string;
  runId?: string;
  /** Runs once the run has ended, in whatever way, and that is saved. */
  onSettled?: () => Promise<void>;
}

interface PrepareAgentRunResult {
  agent: ToolLoopAgent;
  messages: ReconstructedMessage[];
  /** The row the reply is saved to. */
  replyId: string;
}

type PrepareResult = { status: "ready"; result: PrepareAgentRunResult };

/** Throws a RunConflictError for a retry that must not run. */
export async function prepareAgentRun({
  instanceId,
  userMessage,
  userContentParts,
  source,
  userMessageType,
  userMessageId,
  runId = crypto.randomUUID(),
  onSettled,
}: PrepareAgentRunParams): Promise<PrepareResult> {
  const instance = await findInstance(instanceId);
  if (!instance) {
    throw new Error("Instance not found");
  }

  const run = await claimRun({
    instanceId,
    runId,
    userMessageId,
    userParts: userContentParts?.length
      ? userContentParts
      : [{ type: "text", text: userMessage }],
    source,
    userMessageType,
  });
  const recorder = new RunRecorder({
    messageId: run.replyId,
    runId,
    maxSteps: MAX_STEPS,
    onSettled,
  });

  try {
    const result = await buildRun({
      instance,
      run,
      runId,
      recorder,
      source,
    });
    return { status: "ready", result: { ...result, replyId: run.replyId } };
  } catch (error) {
    await recorder.interrupt();
    throw error;
  }
}

function findInstance(id: string) {
  return db.composioClawInstance.findUnique({
    where: { id },
    include: {
      crew: { select: { name: true, role: true }, orderBy: { createdAt: "asc" } },
    },
  });
}

interface BuildRunParams {
  instance: NonNullable<Awaited<ReturnType<typeof findInstance>>>;
  run: ClaimedRun;
  runId: string;
  recorder: RunRecorder;
  source: MessageSource;
}

async function buildRun({
  instance,
  run,
  runId,
  recorder,
  source,
}: BuildRunParams): Promise<Omit<PrepareAgentRunResult, "replyId">> {
  const instanceId = instance.id;
  const userMessage = run.userParts
    .flatMap((part) => (part.type === "text" ? [part.text] : []))
    .join("\n")
    .trim();

  const user = await db.user.findUnique({
    where: { id: instance.userId },
    select: { timezone: true },
  });

  const userTimezone = user?.timezone ?? "UTC";

  const relevantMemories = await searchMemoriesForContext(instanceId, userMessage);

  const systemPrompt = sanitizeString(
    buildSystemPrompt({
      soulPrompt: instance.soulPrompt,
      identityPrompt: instance.identityPrompt,
      userPrompt: instance.userPrompt,
      relevantMemories,
      hasCompactionSummary: !!instance.lastCompactionSummary,
      userTimezone,
      source,
      crew: instance.crew,
      asksForApproval: instance.approvalMode === "ask",
    }),
  );

  const dbMessages = await loadContextMessages(
    instanceId,
    instance.lastCompactionAt,
    // Already recorded, but the message is added as the current one below.
    [run.userMessageId, run.replyId],
  );
  const aiMessages = buildContext(
    dbMessages,
    instance.lastCompactionSummary,
    userMessage,
    run.userParts,
  );

  const contextWindow = getContextWindow(instance.anthropicModel);
  const { messages: prunedMessages } = pruneContext(aiMessages, contextWindow);

  // Add cache breakpoint to last history message (before new user message)
  // so the conversation prefix is cached across turns
  if (prunedMessages.length >= 2) {
    const lastHistoryIndex = prunedMessages.length - 2;
    const msg = prunedMessages[lastHistoryIndex]!;
    prunedMessages[lastHistoryIndex] = {
      ...msg,
      providerOptions: {
        anthropic: { cacheControl: { type: "ephemeral" } },
      },
    };
  }

  const composio = createComposioClient();
  const session = await composio.create(instance.userId, {
    manageConnections: {
      waitForConnections: true,
    },
  });
  const composioTools = await session.tools();
  const model = resolveModel(instance.anthropicModel);

  const appTools = sanitizeToolResults(
    gateTools({
      tools: composioTools,
      composioSessionId: session.sessionId,
      context: {
        instanceId,
        replyId: run.replyId,
        runId,
        turnId: null,
        source,
        guard: "none",
        shouldSkip: async () => false,
        recordEffect: () => undefined,
      },
    }),
  );

  const allTools = recorder.recordTools({
    ...appTools,
    ...sanitizeToolResults(
      createCustomTools({
        instanceId,
        userTimezone,
        model,
        appTools,
        hasCrew: instance.crew.length > 0,
      }),
    ),
  });

  const agent = new RecordedAgent(
    {
      model,
      instructions: {
        role: "system",
        content: systemPrompt,
        providerOptions: {
          anthropic: { cacheControl: { type: "ephemeral" } },
        },
      } satisfies SystemModelMessage,
      tools: allTools,
      stopWhen: stepCountIs(MAX_STEPS),
      onStepFinish: (step) => recorder.finishStep(step),
      onFinish: async ({ totalUsage }) => {
        await recorder.finish(totalUsage);

        const settings: CompactionSettings = {
          contextWindow,
          ...DEFAULT_COMPACTION_SETTINGS,
        };
        // Fire-and-forget post-response tasks
        void runPostResponseTasks({
          instanceId,
          instance: {
            modelId: instance.anthropicModel,
            compactionCount: instance.compactionCount,
            memoryFlushCount: instance.memoryFlushCount,
            lastCompactionSummary: instance.lastCompactionSummary,
            lastCompactionAt: instance.lastCompactionAt,
          },
          contextTokens:
            (totalUsage.inputTokens ?? 0) + (totalUsage.outputTokens ?? 0),
          settings,
          prunedMessages,
        });
      },
    },
    recorder,
  );

  return { agent, messages: prunedMessages };
}

export type {
  PrepareAgentRunParams,
  PrepareResult,
  PrepareAgentRunResult,
  MessageSource,
};
