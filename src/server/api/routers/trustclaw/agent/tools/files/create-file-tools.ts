import type { ToolSet } from "ai";
import { canDraw } from "~/server/files/making/can-draw";
import type { AiBudget } from "../../../ai-limit/ai-budget";
import { createAttachFileTool } from "./attach-file";
import { createCreateFileTool } from "./create-file";
import { createCreateImageTool } from "./create-image";
import { createListFilesTool } from "./list-files";
import { createReadFileTool } from "./read-file";
import { createSendFileTool } from "./send-file";

interface FileToolsParams {
  instanceId: string;
  budget: AiBudget;
  timezone: string;
  /** Whether fetching an address can't carry private data out. */
  canFetch: (url: string) => Promise<boolean>;
}

export function createFileTools({
  instanceId,
  budget,
  timezone,
  canFetch,
}: FileToolsParams) {
  /** Shows nothing to the user, so a crew member can have it too. */
  const quiet = {
    read_file: createReadFileTool(instanceId, budget),
    list_files: createListFilesTool(instanceId, timezone),
    attach_file: createAttachFileTool(instanceId),
  } satisfies ToolSet;
  return {
    quiet,
    all: {
      ...quiet,
      create_file: createCreateFileTool(instanceId),
      ...(canDraw() && {
        create_image: createCreateImageTool(instanceId, budget),
      }),
      send_file: createSendFileTool({ instanceId, canFetch }),
    } satisfies ToolSet,
  };
}
