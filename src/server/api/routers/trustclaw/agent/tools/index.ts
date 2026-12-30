import type { LanguageModel, ToolSet } from "ai";
import type { AiBudget } from "../../ai-limit/ai-budget";
import type { WireEvent } from "../../../conversation/wire";
import type { GateContext } from "../approvals/gate-context";
import type { RunRecorder } from "../run-recorder";
import { createAcknowledgeTool } from "./acknowledge";
import { createApproveRequestTool } from "./approve-request";
import { createBriefPublishTool } from "./brief-publish";
import { createChangeSettingsTool } from "./change-settings";
import { createDelegateTool } from "./delegate";
import { createFileTools } from "./files/create-file-tools";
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
  /** Whether opening an address can't carry private data out. */
  canFetch: (url: string) => Promise<boolean>;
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
  canFetch,
  emit,
  hasCrew,
}: CustomToolsParams): ToolSet {
  const { instanceId, source } = context;
  const isStrict = context.guard === "strict";
  const memorySearch = createMemorySearchTool(instanceId, budget);
  const files = createFileTools({
    instanceId,
    budget,
    timezone: userTimezone,
    canFetch,
  });

  return guardOwnTools(
    {
      ...(!isStrict && {
        memory_save: createMemorySaveTool(instanceId, budget),
      }),
      memory_search: memorySearch,
      ...files.all,
      schedule: createScheduleTool(instanceId, userTimezone, {
        isListOnly: isStrict,
      }),
      panel_save: createPanelSaveTool(instanceId),
      panel_list: createPanelListTool(instanceId),
      suggest_action: createSuggestActionTool(instanceId),
      brief_publish: createBriefPublishTool(instanceId),
      withdraw_request: createWithdrawRequestTool(instanceId),
      // Both go by their own words, which a scheduled run or a tap doesn't have.
      ...(source !== "cron" &&
        !isStrict && {
          approve_request: createApproveRequestTool({ context, budget }),
          change_settings: createChangeSettingsTool({ context, budget }),
        }),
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
              { memory_search: memorySearch, ...files.quiet },
              { shouldSkip: context.shouldSkip, recordEffect },
            ),
          }),
        }),
      }),
    },
    context,
  );
}
