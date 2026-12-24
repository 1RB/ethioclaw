import type { Tx } from "../trustclaw/agent/conversation/with-instance-lock";
import type { ThreadMessage } from "./thread-message";

/**
 * Loads messages of this instance by id with all that `toThreadMessage` needs,
 * oldest first. Ids that aren't in the thread are left out. Pass `db` or, inside
 * the lock, the transaction.
 */
export function loadThreadMessages(
  _client: Tx,
  _params: { instanceId: string; ids: string[] },
): Promise<ThreadMessage[]> {
  throw new Error("loadThreadMessages is not built yet");
}
