import type { EditOutput } from "./edit.schema";

export interface EditMessageParams {
  instanceId: string;
  id: string;
  text: string;
  /** Telegram's `edit_date`. An edit older than the stored one is ignored. */
  editedAt?: Date;
}

/**
 * Edits a message for `conversation.edit` and for Telegram. Takes the lock
 * itself. Call `ensureAnswered` after "rerun" and "correction".
 */
export function editMessage(
  _params: EditMessageParams,
): Promise<EditOutput | { outcome: "not_found" | "too_late" }> {
  throw new Error("editMessage is not built yet");
}
