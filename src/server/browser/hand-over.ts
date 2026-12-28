import { sayDoing } from "./doing";
import { withSession } from "./session-store";

/** Asks the user to do something on the open page themselves. */
export function handOver(key: string, reason: string): Promise<void> {
  return withSession(key, { canCreate: false }, async (session) => {
    session.asked = reason;
    sayDoing(session, "Waiting for you");
  });
}
