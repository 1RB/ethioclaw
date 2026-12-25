"use client";

import { useEffect, useRef, useState } from "react";
import { notifyManager } from "@tanstack/react-query";
import { trpc } from "~/clients/trpc";
import type { RouterOutputs } from "~/clients/trpc";
import { getHasAnswer, getRefusal } from "~/clients/trpc/errors";
import type { ApprovalEdit } from "~/server/api/routers/assistant/decideApproval.schema";
import { conversationStore } from "../conversation/store/conversation-store";
import { useCardDrafts } from "../conversation/store/use-card-drafts";
import { useConversationActions } from "../conversation/store/use-conversation-actions";
import { withTimeLimit } from "../conversation/store/with-time-limit";
import { noteCardOnScreen } from "../conversation/thread/cat-card";
import { hasReducedMotion } from "../conversation/thread/glide";
import {
  describeStillOpen,
  describeUnknown,
  type DecisionFailure,
} from "./describe-failure";
import { drawDecided } from "./draw-decided";

export type Decision = RouterOutputs["assistant"]["decideApproval"];
type Approval = RouterOutputs["assistant"]["getApproval"];

/** An answer that takes less says enough by itself. */
const SLOW_MS = 1_000;
const CHECK_MS = 4_000;
/** When it is looked at again after an answer got lost, and from when that counts. */
const LOST_CHECKS_MS = [1_000, 3_000];
const ARRIVED_MS = 3_000;
/** The cat's paws are off the card by then. The answer itself waits for nothing. */
const LET_GO_MS = 140;
/** How long the cat is pleased before the card closes. */
const PLEASED_MS = 150;

type Asked = "approve" | "deny";

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Always changed in one piece, so that the card shows either one or the other. */
interface Deciding {
  /** From the tap until it is known what became of it. */
  asked: Asked | null;
  /** While it is tried again, this is still the last one. */
  failure: DecisionFailure | null;
  /** How often it failed. The same words twice are news both times. */
  failures: number;
}

interface DecideOptions {
  approval: Approval;
  onDecided?: (decision: Decision) => void;
}

/**
 * Whether the assistant goes on after this: none of its other requests waits, and
 * at least one of them all was carried out or tried.
 */
function getWillGoOn(
  { id, messageId }: Approval,
  status: Approval["status"],
): boolean {
  if (!messageId) return false;
  const { cards, pending } = conversationStore.getState();
  const others = Object.values(cards).filter(
    (card) => card.id !== id && card.messageId === messageId,
  );
  const isOpen = [...others, ...pending].some(
    (card) =>
      card.id !== id &&
      card.messageId === messageId &&
      (card.status === "pending" || card.status === "executing"),
  );
  const hasRun = [status, ...others.map((card) => card.status)].some(
    (known) => known === "approved" || known === "failed",
  );
  return hasRun && !isOpen;
}

export function useDecideApproval({ approval, onDecided }: DecideOptions) {
  const { id, inputHash, slugs } = approval;
  const utils = trpc.useUtils();
  const { kick, startDeciding, endDeciding } = useConversationActions();
  const [{ asked, failure, failures }, setDeciding] = useState<Deciding>({
    asked: null,
    failure: null,
    failures: 0,
  });
  const fail = (next: DecisionFailure, stillAsked: Asked | null = null) =>
    setDeciding((last) => ({
      asked: stillAsked,
      failure: next,
      failures: last.failures + 1,
    }));
  const [isPleased, setIsPleased] = useState(false);
  /** When an answer got lost whose request may still be on its way. */
  const lostAtRef = useRef(-Infinity);
  const isClosingRef = useRef(false);
  const [wasDecidedHere, setWasDecidedHere] = useState(false);
  const letGoRef = useRef<Promise<void>>(Promise.resolve());

  const read = () =>
    withTimeLimit((signal) =>
      utils.client.assistant.getApproval.query({ id }, { signal }),
    );

  /** Lets the cat finish what it does. Under a card that moves, nobody would see it. */
  const close = async (decided: Approval) => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    if (decided.status === "approved" && !hasReducedMotion()) {
      setIsPleased(true);
      await wait(PLEASED_MS);
    }
    await letGoRef.current;
    settle(decided);
  };

  /** Puts the outcome everywhere at once, so that the thread moves once. */
  const settle = (decided: Approval) => {
    const willGoOn = getWillGoOn(approval, decided.status);
    void utils.assistant.getApproval.cancel({ id });
    // Queries tell the page a moment later than a store does. In one batch
    // nothing is painted in between.
    notifyManager.batch(() => {
      utils.assistant.getApproval.setData({ id }, decided);
      notifyManager.schedule(() => {
        // First, so that the cat goes to the next card in the same frame
        noteCardOnScreen(id, false);
        endDeciding(id, decided.status);
        kick({ willGoOn });
        setDeciding({ asked: null, failure: null, failures: 0 });
        setIsPleased(false);
        useCardDrafts.getState().clearDraft(id);
        if (decided.status === "approved" || decided.status === "failed") {
          onDecided?.({ status: decided.status, error: decided.error });
        } else if (decided.status === "denied") {
          onDecided?.({ status: "denied", error: null });
        }
      });
    });
  };

  /** Asks what became of it. False if that can't be told yet. */
  const check = async (
    decision: Asked,
    refusal: string | null,
  ): Promise<boolean> => {
    let current: Approval;
    try {
      current = await read();
    } catch {
      return false;
    }
    if (current.status !== "pending") {
      void close(current);
      return true;
    }
    if (performance.now() - lostAtRef.current < ARRIVED_MS) return false;
    endDeciding(id, null);
    // It may have changed since it was shown
    utils.assistant.getApproval.setData({ id }, current);
    fail(describeStillOpen({ slugs, decision, refusal }));
    return true;
  };

  const mutation = trpc.assistant.decideApproval.useMutation({
    networkMode: "always",
    // Any error can come after the call went out, so only the request itself
    // tells how it stands
    onError: async (error, { decision }) => {
      if (!getHasAnswer(error)) lostAtRef.current = performance.now();
      await letGoRef.current;
      if (await check(decision, getRefusal(error))) return;
      fail(describeUnknown({ slugs, decision }), decision);
    },
    onSuccess: async (answer, { edits }) => {
      const drawn = drawDecided(approval, answer, edits ?? []);
      if (drawn) return close(drawn);
      await letGoRef.current;
      // How much of it went wrong only the stored one knows
      settle(
        await read().catch(() => ({
          ...approval,
          ...answer,
          decidedAt: new Date(),
        })),
      );
    },
    onSettled: () => {
      void utils.assistant.getApproval.invalidate({ id });
      void utils.assistant.listApprovals.invalidate();
      void utils.assistant.getActivity.invalidate();
    },
  });

  const isUnknown = failure?.kind === "unknown";
  useEffect(() => {
    if (!isUnknown || !asked) return;
    const again = () => void check(asked, null);
    const timer = setInterval(again, CHECK_MS);
    const soon = LOST_CHECKS_MS.map((ms) => setTimeout(again, ms));
    window.addEventListener("online", again);
    return () => {
      clearInterval(timer);
      soon.forEach(clearTimeout);
      window.removeEventListener("online", again);
      endDeciding(id, null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `check` only reads what stays the same
  }, [isUnknown, asked, id, endDeciding]);

  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    if (!asked) return;
    const timer = setTimeout(() => setIsSlow(true), SLOW_MS);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [asked]);

  const decide = (decision: Asked, edits: ApprovalEdit[]) => {
    // The sheet it was sent from is in sight a little longer
    if (asked || approval.status !== "pending") return;
    setWasDecidedHere(true);
    if (!navigator.onLine) {
      fail(describeStillOpen({ slugs, decision, isOffline: true }));
      return;
    }
    setDeciding({ asked: decision, failure, failures });
    startDeciding(id);
    letGoRef.current = wait(LET_GO_MS);
    mutation.mutate({
      id,
      decision,
      // Names the request as it was shown, so nothing else can run
      expectedHash: inputHash,
      ...(decision === "approve" && edits.length > 0 && { edits }),
    });
  };

  return {
    decide,
    /** From the tap until it is known what became of it. */
    deciding: asked,
    /** It takes long enough to say so. */
    isSlow: isSlow || isUnknown,
    failure,
    failures,
    /** It went out, and the card is about to close. */
    isPleased,
    wasDecidedHere,
  };
}
