import { TRPCError } from "@trpc/server";
import { askBrowser, canBrowse } from "~/server/browser/ask-browser";
import type { ControlRequest } from "~/server/browser/control/control.schema";
import type { LiveState } from "~/server/browser/live/live-event.schema";

/** Has the browser do something for the user, or throws what they can be told. */
export async function askForUser(
  request: Exclude<ControlRequest, { action: "signOut" }>,
): Promise<LiveState> {
  if (!canBrowse()) {
    throw new TRPCError({ code: "NOT_FOUND", message: "There is no browser" });
  }
  const reply = await askBrowser(request);
  switch (reply?.status) {
    case "done":
      if (reply.state) return reply.state;
      break;
    case "failed":
      throw new TRPCError({ code: "BAD_REQUEST", message: reply.message });
    case "closed":
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "That page is closed by now",
      });
    case "not_yours":
      throw new TRPCError({
        code: "CONFLICT",
        message: "Take over again to go on",
      });
  }
  throw new TRPCError({
    code: "SERVICE_UNAVAILABLE",
    message: "The browser can't be reached right now",
  });
}
