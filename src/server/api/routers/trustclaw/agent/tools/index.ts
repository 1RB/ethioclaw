import type { LanguageModel, ToolSet } from "ai";
import { createBriefPublishTool } from "./brief-publish";
import { createDelegateTool } from "./delegate";
import { createMemorySaveTool } from "./memory-save";
import { createMemorySearchTool } from "./memory-search";
import { createPanelListTool } from "./panel-list";
import { createPanelSaveTool } from "./panel-save";
import { createScheduleTool } from "./schedule";
import { createSuggestActionTool } from "./suggest-action";
export { searchMemoriesForContext } from "./memory-search";

interface CustomToolsParams {
  instanceId: string;
  userTimezone: string;
  model: LanguageModel;
  /** App tools shared with crew members. Must already be approval-gated. */
  appTools: ToolSet;
  hasCrew: boolean;
}

export function createCustomTools({
  instanceId,
  userTimezone,
  model,
  appTools,
  hasCrew,
}: CustomToolsParams): ToolSet {
  const memorySearch = createMemorySearchTool(instanceId);

  return {
    memory_save: createMemorySaveTool(instanceId),
    memory_search: memorySearch,
    schedule: createScheduleTool(instanceId, userTimezone),
    panel_save: createPanelSaveTool(instanceId),
    panel_list: createPanelListTool(instanceId),
    suggest_action: createSuggestActionTool(instanceId),
    brief_publish: createBriefPublishTool(instanceId),
    ...(hasCrew && {
      delegate: createDelegateTool({
        instanceId,
        model,
        userTimezone,
        tools: { ...appTools, memory_search: memorySearch },
      }),
    }),
  };
}
