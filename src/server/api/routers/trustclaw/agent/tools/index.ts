import type { LanguageModel, ToolSet } from "ai";
import type { AiBudget } from "../../ai-limit/ai-budget";
import type { WireEvent } from "../../../conversation/wire";
import type { GateContext } from "../approvals/gate-context";
import type { RunRecorder } from "../run-recorder";
import { createAcknowledgeTool } from "./acknowledge";
import { createBriefPublishTool } from "./brief-publish";
import { createDelegateTool } from "./delegate";
import { guardOwnTools } from "./guard-own-tools";
import { createMemorySaveTool } from "./memory-save";
import { createMemorySearchTool } from "./memory-search";
import { createPanelListTool } from "./panel-list";
import { createPanelSaveTool } from "./panel-save";
import { createReactTool } from "./react";
import { createScheduleTool } from "./schedule";
import { createSuggestActionTool } from "./suggest-action";
import { createWithdrawRequestTool } from "./withdraw-request";
export { searchMemoriesForContext } from "./memory-search";

interface CustomToolsParams {
  context: GateContext;
  recorder: RunRecorder;
  userTimezone: string;
  model: LanguageModel;
  budget: AiBudget;
  /** Approval-gated app tools that report what they do to the given recorder. */
  createAppTools: (recordEffect: GateContext["recordEffect"]) => ToolSet;
  shouldPause: () => Promise<boolean>;
  emit?: (event: WireEvent) => void;
  hasCrew: boolean;
}

/**
 * Our own tools. Under a strict guard, the request may have been shaped by an
 * email, so nothing that lasts can come from it: no memories, no schedules.
 */
export function createCustomTools({
  context,
  recorder,
  userTimezone,
  model,
  budget,
  createAppTools,
  shouldPause,
  emit,
  hasCrew,
}: CustomToolsParams): ToolSet {
  const { instanceId, source } = context;
  const isStrict = context.guard === "strict";
  const memorySearch = createMemorySearchTool(instanceId, budget);

  return guardOwnTools(
    {
      ...(!isStrict && {
        memory_save: createMemorySaveTool(instanceId, budget),
      }),
      memory_search: memorySearch,
      schedule: createScheduleTool(instanceId, userTimezone, {
        isListOnly: isStrict,
      }),
      panel_save: createPanelSaveTool(instanceId),
      panel_list: createPanelListTool(instanceId),
      suggest_action: createSuggestActionTool(instanceId),
      brief_publish: createBriefPublishTool(instanceId),
      withdraw_request: createWithdrawRequestTool(instanceId),
      // A scheduled run has no message to react to, and has to report.
      ...(source !== "cron" && { acknowledge: createAcknowledgeTool() }),
      ...(emit && { react: createReactTool({ context, emit }) }),
      ...(hasCrew && {
        delegate: createDelegateTool({
          context,
          model,
          recorder,
          userTimezone,
          shouldPause,
          createTools: (recordEffect) => ({
            ...createAppTools(recordEffect),
            ...guardOwnTools(
              { memory_search: memorySearch },
              { shouldSkip: context.shouldSkip, recordEffect },
            ),
          }),
        }),
      }),
    },
    context,
  );
}
