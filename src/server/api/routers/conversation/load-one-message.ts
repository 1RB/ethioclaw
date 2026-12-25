import { TRPCError } from "@trpc/server";
import { db } from "~/server/clients/db";
import { loadThreadMessages } from "./load-thread-messages";
import type { ThreadMessage } from "./thread-message";

/** Throws NOT_FOUND if it isn't in this instance's thread. */
export async function loadOneMessage(
  instanceId: string,
  id: string,
): Promise<ThreadMessage> {
  const [message] = await loadThreadMessages(db, { instanceId, ids: [id] });
  if (!message) throw new TRPCError({ code: "NOT_FOUND" });
  return message;
}
