import { TRPCError } from "@trpc/server";
import { zodSchema } from "ai";
import type { Tool } from "ai";
import type { AiBudget } from "../../ai-limit/ai-budget";
import { describedFill } from "~/server/browser/browser-call.schema";
import { resolveSecrets } from "~/server/saved-logins/resolve-secrets";
import { checkAgreement } from "../approvals/check-agreement";
import { decideRequest } from "../approvals/decide-request";
import { findAgreeable, type AgreeableCard } from "../approvals/find-agreeable";
import type { GateContext } from "../approvals/gate-context";
import { runDecided } from "../approvals/run-decided";
import { SKIPPED_CALL } from "../approvals/skipped-call";
import { stripLegacyTitle } from "../approvals/strip-legacy-title";
import {
  approveRequestSchema,
  type ApprovedRequest,
  type ApproveRequestInput,
} from "./approve-request.schema";

const NOT_WAITING =
  "NOT done. Their message can't be about this one: it isn't waiting any more, or its card came after they wrote. If it waits, its card is there for them.";
const UNCLEAR =
  "NOT done. It isn't clear that their words are a yes to exactly this. Ask in one short question which one they mean, or whether to go ahead. Once they answer, call this again.";
const NOT_CHECKED =
  "NOT done. Their yes couldn't be checked right now. Say that the button on the card works.";

/** The names of the private fields that nobody has filled in, or null if none. */
async function findMissing(
  instanceId: string,
  input: AgreeableCard["approval"]["input"],
): Promise<string | null> {
  const form = describedFill.safeParse(input);
  if (!form.success || (await resolveSecrets(instanceId, form.data))) {
    return null;
  }
  return form.data.fields
    .flatMap(({ field, private: asked }) => (asked ? [field] : []))
    .join(", ");
}

/**
 * Lets a typed yes do what the button on a card does. The model only names the
 * cards. Whether the user agreed is worked out from their own words, by a check
 * that nothing the assistant read can reach.
 */
export function createApproveRequestTool({
  context,
  budget,
}: {
  context: GateContext;
  budget: AiBudget;
}): Tool<ApproveRequestInput, Record<string, unknown>> {
  const { instanceId, replyId, runId, turnId } = context;

  const approve = async ({
    approval,
    correctedId,
  }: AgreeableCard): Promise<ApprovedRequest> => {
    const { id, inputHash, slugs, input } = approval;
    const title = stripLegacyTitle(approval.title, slugs);
    const request = { approvalId: id, title };
    try {
      const form = describedFill.safeParse(input);
      const secrets = form.success
        ? await resolveSecrets(instanceId, form.data)
        : [];
      if (!secrets) {
        return { ...request, state: "not_done", message: NOT_WAITING };
      }
      const decided = await decideRequest({
        instanceId,
        id,
        decision: "approve",
        expectedHash: inputHash,
        heardBy: { replyId, runId, turnId },
        agreedCardId: correctedId ?? undefined,
      });
      const { error, isUncertain, output } = await runDecided({
        instanceId,
        decided,
        secrets,
        continuedBy: replyId,
      });
      return {
        ...request,
        state: isUncertain ? "uncertain" : error ? "failed" : "done",
        message: error ?? "Approved and done.",
        output,
      };
    } catch (error) {
      if (!(error instanceof TRPCError)) throw error;
      return {
        ...request,
        state: "not_done",
        message: `NOT done. ${error.message}`,
      };
    }
  };

  return {
    description:
      "Do what waits on a card, because the user's newest message says yes to it in their own words. Give the ids of the cards they mean. The app checks their words itself",
    inputSchema: zodSchema(approveRequestSchema),
    execute: async ({ approvalIds }, { toolCallId, abortSignal }) => {
      const refuse = (approvalId: string, message: string, title = "") => ({
        approvalId,
        title,
        state: "not_done" as const,
        message,
      });
      const ids = [...new Set(approvalIds)];
      const found = await findAgreeable({ instanceId, replyId });
      const isKnown = (id: string) =>
        found.cards.some(({ approval }) => approval.id === id);
      if (!ids.some(isKnown)) {
        return {
          requests: ids.map((id) => refuse(id, NOT_WAITING)),
          waiting: found.cards.map(({ approval: { id, title, slugs } }) => ({
            approvalId: id,
            title: stripLegacyTitle(title, slugs),
          })),
        };
      }

      let agreed: AgreeableCard[];
      try {
        agreed = await checkAgreement(found, { budget, signal: abortSignal });
      } catch (error) {
        // The error itself can hold the request, so what was read.
        console.error(
          "[agent] checking a typed yes failed:",
          error instanceof Error ? error.message : "unknown",
        );
        return { requests: ids.map((id) => refuse(id, NOT_CHECKED)) };
      }

      const requests: ApprovedRequest[] = [];
      let hasRun = false;
      for (const id of ids) {
        const card = agreed.find(({ approval }) => approval.id === id);
        if (!card) {
          requests.push(refuse(id, isKnown(id) ? UNCLEAR : NOT_WAITING));
          continue;
        }
        const { title, slugs, input } = card.approval;
        const missing = await findMissing(instanceId, input);
        if (missing !== null) {
          requests.push(
            refuse(
              id,
              `NOT done. They have to type this on the card first, since only they may see it: ${missing}. Tell them which, never ask for it in the chat.`,
              stripLegacyTitle(title, slugs),
            ),
          );
          continue;
        }
        // Asked last, right before anything happens.
        if (await context.shouldSkip()) {
          if (!hasRun) {
            context.recordEffect(toolCallId, "skipped");
            return SKIPPED_CALL;
          }
          requests.push(refuse(id, SKIPPED_CALL.message));
          continue;
        }
        if (!hasRun) context.recordEffect(toolCallId, "change");
        hasRun = true;
        requests.push(await approve(card));
      }
      return { requests };
    },
  };
}
