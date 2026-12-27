import type { MessageGuard } from "~/generated/prisma/client";
import { getDailyCheck } from "~/app/(authenticated)/dashboard/automations/_components/get-daily-check";
import { BRIEF_PROMPT } from "../../../assistant/brief-prompt";
import type { SendAction } from "../../../conversation/send-message.schema";
import type { Tx } from "./with-instance-lock";

export type ResolvedAction =
  | { status: "ok"; contextNote: string; guard: MessageGuard }
  /** Another tap already ran this to-do. */
  | { status: "already_started" }
  | { status: "not_found" };

function ok(contextNote: string, guard: MessageGuard = "none"): ResolvedAction {
  return { status: "ok", contextNote, guard };
}

/**
 * The full request behind something tapped, from the instance's own rows. Call
 * it in the transaction that adds the message: a to-do is taken by whoever is
 * first, and only together with its message.
 */
export async function resolveAction(
  tx: Tx,
  instanceId: string,
  action: Exclude<SendAction, { type: "needs_app" }>,
): Promise<ResolvedAction> {
  switch (action.type) {
    case "suggestion": {
      const taken = await tx.suggestion.updateManyAndReturn({
        where: { id: action.id, instanceId, status: "open" },
        data: { status: "done" },
        select: { prompt: true },
      });
      // An email the assistant read may have shaped it.
      if (taken[0]) return ok(taken[0].prompt, "strict");
      const isKnown = await tx.suggestion.count({
        where: { id: action.id, instanceId },
      });
      return { status: isKnown > 0 ? "already_started" : "not_found" };
    }
    case "panel_refresh": {
      const panel = await tx.panel.findFirst({
        where: { id: action.id, instanceId },
        select: { key: true, title: true, refreshPrompt: true },
      });
      if (!panel) return { status: "not_found" };
      // An email the assistant read may have shaped how it is built.
      return ok(
        `Refresh the panel "${panel.title}" with current data and save it with panel_save under the key "${panel.key}".${
          panel.refreshPrompt ? ` How it is built: ${panel.refreshPrompt}` : ""
        }`,
        "strict",
      );
    }
    case "brief":
      return ok(BRIEF_PROMPT);
    case "schedule":
      return ok(
        `They filled in the form for a new scheduled task. Create it with the schedule tool. Ask only if the time or the task is unclear.${
          getDailyCheck()
            ? " That page says that due tasks run once a day, so set acceptsDailyCheck to true, and say when it will really run."
            : ""
        }`,
      );
    case "browser_done":
      return ok(
        "They had your browser to themselves and gave it back, with the page as they left it. Read it with browser_look, then go on with what they asked for before. What they typed there is private and hidden from you. This is no yes to anything that waits on a card.",
      );
    case "crew": {
      const crew = await tx.crewMember.findMany({
        where: { instanceId },
        select: { name: true },
      });
      const member = crew.find(
        ({ name }) => name.toLowerCase() === action.name.toLowerCase(),
      );
      return member
        ? ok(`This is for ${member.name}. Hand it over with delegate.`)
        : { status: "not_found" };
    }
  }
}
