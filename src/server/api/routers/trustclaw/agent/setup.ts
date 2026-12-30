import type { SystemModelMessage, ToolSet } from "ai";
import { env } from "~/env";
import { getUsedModel, MODEL_NAMES } from "../allowed-models.schema";
import { resolveModel } from "~/server/clients/ai-model";
import { createComposioClient } from "~/server/clients/composio";
import { db } from "~/server/clients/db";
import { getSessionKey, hasBrowser } from "~/server/browser/session-store";
import { withTimeout } from "~/server/with-timeout";
import type { AiBudget } from "../ai-limit/ai-budget";
import type { WireEvent } from "../../conversation/wire";
import type { GateContext } from "./approvals/gate-context";
import { gateTools } from "./approvals/gate-tools";
import { deepSanitize, sanitizeString } from "./context/build-context";
import { pruneContext } from "./context/context-pruning";
import { CONTEXT_WINDOW } from "./context/context-window";
import { describeMoment } from "./context/describe-moment";
import { fitToApi } from "./context/fit-to-api";
import type { RunRecorder } from "./run-recorder";
import { buildSystemPrompt } from "./system-prompt";
import { createCustomTools, searchMemoriesForContext } from "./tools";
import { AddressBook } from "./tools/address-book";
import { collectAddresses } from "./tools/collect-addresses";
import { createBrowserTools } from "./tools/create-browser-tools";
import { isFreeToOpen } from "./tools/is-free-to-open";
import type { ReconstructedMessage } from "./types";

export type MessageSource = "web" | "telegram" | "cron";

const EPHEMERAL = {
  anthropic: { cacheControl: { type: "ephemeral" } },
} as const;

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

/** The user's app tools. Slow to get, so one run uses it for all its turns. */
export interface AppSession {
  sessionId: string;
  tools: ToolSet;
}

/** Throws if the apps can't be reached within `timeoutMs`. */
export function openAppSession(
  instanceId: string,
  timeoutMs: number,
): Promise<AppSession> {
  return withTimeout(
    createAppSession(instanceId),
    timeoutMs,
    "Composio didn't answer in time",
  );
}

async function createAppSession(instanceId: string): Promise<AppSession> {
  const { userId } = await db.composioClawInstance.findUniqueOrThrow({
    where: { id: instanceId },
    select: { userId: true },
  });
  const composio = createComposioClient();
  const session = await composio.create(userId, {
    manageConnections: {
      waitForConnections: true,
      callbackUrl: `${env.NEXT_PUBLIC_APP_URL}/dashboard`,
    },
  });
  const tools = await session.tools();
  // It repeats a request after a timeout or a lost connection by default, which
  // would send an email again that had already gone out.
  composio.getClient().maxRetries = 0;
  return { sessionId: session.sessionId, tools };
}

export function loadAgentInstance(id: string) {
  return db.composioClawInstance.findUniqueOrThrow({
    where: { id },
    include: {
      crew: {
        select: { name: true, role: true },
        orderBy: { createdAt: "asc" },
      },
      user: { select: { timezone: true } },
    },
  });
}

interface AgentSetupParams {
  instance: Awaited<ReturnType<typeof loadAgentInstance>>;
  /** Null if Composio can't be reached. */
  session: AppSession | null;
  context: GateContext;
  recorder: RunRecorder;
  budget: AiBudget;
  messages: ReconstructedMessage[];
  /** What to look up in memory. */
  query: string;
  shouldPause: () => Promise<boolean>;
  /** Reaches whoever watches the conversation. A scheduled run has nobody. */
  emit?: (event: WireEvent) => void;
}

/** Everything the model needs for one reply. */
export async function setUpAgent({
  instance,
  session,
  context,
  recorder,
  budget,
  messages,
  query,
  shouldPause,
  emit,
}: AgentSetupParams) {
  const userTimezone = instance.user.timezone ?? "UTC";
  const model = resolveModel(instance.anthropicModel, budget);
  const system: SystemModelMessage = {
    role: "system",
    content: sanitizeString(
      buildSystemPrompt({
        soulPrompt: instance.soulPrompt,
        identityPrompt: instance.identityPrompt,
        userPrompt: instance.userPrompt,
        hasCompactionSummary: !!instance.lastCompactionSummary,
        source: context.source,
        crew: instance.crew,
        isGuarded: context.guard !== "none",
        canHearThem: context.source !== "cron" && context.guard !== "strict",
        modelName: MODEL_NAMES[getUsedModel(instance.anthropicModel)],
        actsWithoutAsking: instance.approvalMode === "auto",
        areAppsMissing: session === null,
        hasBrowser: hasBrowser(),
      }),
    ),
    providerOptions: EPHEMERAL,
  };

  const book = new AddressBook();
  // Each crew member works at the same time as the others, on pages of their own.
  const createAppTools = (
    recordEffect: GateContext["recordEffect"],
    scope: string = crypto.randomUUID(),
  ) =>
    sanitizeToolResults({
      ...(session &&
        collectAddresses(
          gateTools({
            tools: session.tools,
            composioSessionId: session.sessionId,
            context: { ...context, recordEffect },
          }),
          book,
        )),
      ...(hasBrowser() &&
        createBrowserTools({
          context: { ...context, recordEffect },
          sessionKey: getSessionKey(instance.id, scope),
          book,
          budget,
        })),
    });
  const scope = context.source === "cron" ? context.runId : "chat";
  const tools = recorder.recordTools({
    ...createAppTools(context.recordEffect, scope),
    ...sanitizeToolResults(
      createCustomTools({
        context,
        recorder,
        userTimezone,
        model,
        budget,
        createAppTools,
        shouldPause,
        canFetch: async (url) =>
          (instance.approvalMode === "auto" && context.guard === "none") ||
          isFreeToOpen(url, {
            instanceId: instance.id,
            sessionKey: getSessionKey(instance.id, scope),
            guard: context.guard,
            book,
          }),
        emit,
        hasCrew: instance.crew.length > 0,
      }),
    ),
  });

  const current = describeMoment(
    fitToApi(pruneContext(messages, CONTEXT_WINDOW).messages),
    {
      memories: query
        ? await searchMemoriesForContext(instance.id, query, budget)
        : [],
      timezone: userTimezone,
    },
  );
  // The history before the new message is the same next time, so it is cached. The
  // place that was cached last time is marked too: a reply with many steps would
  // put it too far back to be found.
  const lastTime = current
    .slice(0, -1)
    .map(({ role }) => role)
    .lastIndexOf("user");
  const cached = current.map((message, index) =>
    index === current.length - 2 || index === lastTime - 1
      ? { ...message, providerOptions: EPHEMERAL }
      : message,
  );
  return { model, system, tools, messages: cached };
}
