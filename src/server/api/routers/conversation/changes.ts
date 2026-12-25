import moment from "moment";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "../assistant/require-instance";
import { changesInput, changesOutput } from "./changes.schema";
import { getShownApprovalIds } from "./get-shown-approval-ids";
import { loadCards } from "./load-cards";
import { loadOpenSuggestionIds } from "./load-open-suggestion-ids";
import { loadRunState } from "./load-run-state";
import { loadThreadMessages } from "./load-thread-messages";
import { notePoll } from "./note-poll";
import { selectChanged } from "./select-changed";
import { decodeSince, encodeSince, encodeSinceRow } from "./since";

const MAX_PENDING = 50;

export const changes = protectedProcedure
  .input(changesInput)
  .output(changesOutput)
  .query(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    const since = decodeSince(input.since);
    const now = new Date();

    const instance = await db.composioClawInstance.findUniqueOrThrow({
      where: { id: instanceId },
      select: {
        id: true,
        activeRunId: true,
        activeRunHeartbeatAt: true,
        lastPolledAt: true,
      },
    });
    await notePoll(instance);

    // Read before the messages: a reply that ends in between is then shown as
    // ended with a run still going, which the next answer puts right.
    const runState = await loadRunState(db, instance);
    const changed = await selectChanged(db, { instanceId, since });
    const messages = await loadThreadMessages(db, {
      instanceId,
      ids: changed.shownIds,
    });

    const [cards, pending, openSuggestionIds] = await Promise.all([
      loadCards(db, {
        instanceId,
        OR: [
          { id: { in: getShownApprovalIds(messages) } },
          { messageId: { in: messages.map(({ id }) => id) } },
          { createdAt: { gte: since.from } },
          { decidedAt: { gte: since.from } },
          { status: "pending", expiresAt: { gte: since.from, lte: now } },
          {
            status: "executing",
            decidedAt: { gte: moment(since.from).subtract(1, "hour").toDate() },
          },
        ],
      }),
      loadCards(
        db,
        { instanceId, status: "pending", expiresAt: { gt: now } },
        MAX_PENDING,
      ),
      loadOpenSuggestionIds(db, instanceId),
    ]);

    return {
      messages,
      removedIds: changed.removedIds,
      ...runState,
      cards,
      pending,
      openSuggestionIds,
      since: changed.last ? encodeSinceRow(changed.last) : encodeSince(now),
    };
  });
