import type { GateContext } from "./gate-context";

export interface HeldCallRequest {
  toolName: string;
  input: Record<string, unknown>;
  slugs: string[];
  composioSessionId: string;
}

export type HeldCallResult =
  | { status: "held"; approvalId: string; title: string }
  /** A newer message arrived, or this run lost its reply. Nothing was created. */
  | { status: "skipped" };

/**
 * Creates the approval for a held call, or points the undecided one with the
 * same input at this reply. Takes the lock itself, and first checks that the
 * reply still belongs to the run and that no newer user message waits. An edit
 * therefore never leaves behind a request made from the old text.
 */
export function createOrReuseApproval(
  _context: GateContext,
  _request: HeldCallRequest,
): Promise<HeldCallResult> {
  throw new Error("createOrReuseApproval is not built yet");
}
