import type { MessageGuard } from "~/generated/prisma/client";
import type { MessageSource } from "../setup";
import type { ToolEffect } from "../tool-effect.schema";

/** What the gate knows about the run whose calls it checks. */
export interface GateContext {
  instanceId: string;
  replyId: string;
  /** The run stops owning the reply once the row has another one. */
  runId: string;
  /** Null for scheduled runs, which belong to no turn. */
  turnId: string | null;
  source: MessageSource;
  /** Anything but "none" holds every change, even in auto mode. */
  guard: MessageGuard;
  /**
   * Whether a change must not start, because a newer message waits or the user
   * is typing one. Always false for scheduled runs.
   */
  shouldSkip: () => Promise<boolean>;
  /** Called before a call runs or is held back. For one call the last effect counts. */
  recordEffect: (toolCallId: string, effect: ToolEffect) => void;
}
