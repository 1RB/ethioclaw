"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { RouterOutputs } from "~/clients/trpc";
import type { CardCatState } from "~/components/cat/card-cat";
import { useMediaQuery } from "~/components/core/use-media-query";
import { preloadResponsiveSheet } from "~/components/ui/responsive-sheet";
import type { ApprovalEdit } from "~/server/api/routers/assistant/decideApproval.schema";
import { describeEditedCall } from "~/server/api/routers/trustclaw/agent/approvals/describe-edited-call";
import { useCardDrafts } from "../conversation/store/use-card-drafts";
import { ApprovalButtons, EditButtons } from "./approval-buttons";
import { ApprovalCalls } from "./approval-calls";
import { ApprovalEditor } from "./approval-editor";
import { ApprovalHeader } from "./approval-header";
import { ApprovalOutcome } from "./approval-outcome";
import { describeVerb } from "./describe-verb";
import { EditSheet } from "./edit-sheet";
import { editInput } from "./edit-input";
import { FailureLine } from "./failure-line";
import { getCardCalls } from "./get-card-calls";
import { GuardedButtons } from "./guarded-buttons";
import { CardPart, RequestCard } from "./request-card";
import { useDecideApproval, type Decision } from "./use-decide-approval";

interface ApprovalRequestProps {
  approval: RouterOutputs["assistant"]["getApproval"];
  /** The cat is on it while it waits. */
  hasCat: boolean;
  /** The request came in just now. */
  isNew: boolean;
  onDecided?: (decision: Decision) => void;
}

/** The cat is on the card by then. */
const SHEET_MS = 600;

const NO_EDITS: ApprovalEdit[] = [];

const isSamePlace = (a: ApprovalEdit, b: ApprovalEdit) =>
  a.call === b.call && a.key.join("\n") === b.key.join("\n");

/** One request on its card, from waiting until it was sent, skipped or didn't work. */
export function ApprovalRequest({
  approval,
  hasCat,
  isNew,
  onDecided,
}: ApprovalRequestProps) {
  const { id, slugs, toolName, input, app, wasEdited, status } = approval;
  const isPending = status === "pending";
  const fieldsRef = useRef<HTMLDivElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const [wantsEdit, setWantsEdit] = useState(false);
  const usesSheet = useMediaQuery("(width < 64rem), (pointer: coarse)");
  const isEditing = wantsEdit && isPending;
  const editsHere = isEditing && !usesSheet;
  // The card and the sheet each take a while to close. In one go it is a long frame
  const wasPending = useDeferredValue(isPending);
  const edits = useCardDrafts(({ drafts }) => drafts[id]) ?? NO_EDITS;
  const { setDraft, clearDraft } = useCardDrafts.getState();
  const {
    decide,
    deciding,
    isSlow,
    isPleased,
    failure,
    failures,
    wasDecidedHere,
  } = useDecideApproval({ approval, onDecided });

  // Before the first tap on Edit, which then has nothing to wait for. Not while
  // the card still comes in
  const [isSheetAtHand, setIsSheetAtHand] = useState(false);
  useEffect(() => {
    if (!isPending || !usesSheet) return;
    const loading = preloadResponsiveSheet();
    const timer = setTimeout(
      () => void loading.then(() => setIsSheetAtHand(true)),
      SHEET_MS,
    );
    return () => clearTimeout(timer);
  }, [isPending, usesSheet]);

  const editedInput = useMemo(() => editInput(input, edits), [input, edits]);
  const calls = useMemo(
    () => getCardCalls(slugs, toolName, editedInput),
    [slugs, toolName, editedInput],
  );
  // A changed text may leave the assistant's sentence behind
  const title =
    edits.length > 0 ? describeEditedCall(slugs, editedInput) : approval.title;
  const isEditable = calls.some(({ fields }) =>
    fields.some(({ leaves }) => leaves.some((leaf) => leaf.isEditable)),
  );

  // The cat sinks behind the card it was on, and not behind the next one it goes to
  const [hadCat, setHadCat] = useState(hasCat && isPending);
  if (hasCat && isPending && !hadCat) setHadCat(true);
  const getCat = (): CardCatState | null => {
    if (!hadCat) return null;
    if (status === "approved") return "done";
    if (!isPending || !hasCat) return "skipped";
    if (isPleased) return "pleased";
    if (deciding) return deciding === "approve" ? "letting-go" : "skipping";
    return failure ? "failed" : "waiting";
  };

  const handleChange = (edit: ApprovalEdit) =>
    setDraft(id, [...edits.filter((other) => !isSamePlace(other, edit)), edit]);
  // In place, the button that was pressed goes away with the focus on it
  const handleEdit = () => {
    flushSync(() => setWantsEdit(true));
    fieldsRef.current
      ?.querySelector("textarea")
      ?.focus({ preventScroll: true });
  };
  const handleCancel = () => {
    flushSync(() => {
      clearDraft(id);
      setWantsEdit(false);
    });
    editRef.current?.focus({ preventScroll: true });
  };

  const buttons = {
    verb: failure?.canRetry ? "Try again" : describeVerb(slugs, calls.length),
    // Until the sheet has gone, its buttons stay as they were
    deciding: isPending ? deciding : ("approve" as const),
    isSlow,
    onApprove: () => decide("approve", edits),
  };
  const editor = <ApprovalEditor calls={calls} onChange={handleChange} />;
  const failureLine = failure && (
    <FailureLine
      text={failure.text}
      count={failures}
      isPast={deciding !== null && failure.kind !== "unknown"}
    />
  );
  const mode = editsHere ? "edit" : "decide";

  return (
    <>
      <RequestCard
        title={title}
        shape={isPending ? `${mode} ${failure?.text ?? ""}` : "decided"}
        isAnswer={wasDecidedHere || wantsEdit}
        cat={getCat()}
        hasEntrance={isNew}
        isDecidedHere={!isPending && wasDecidedHere}
      >
        <CardPart key="header">
          <ApprovalHeader
            app={app}
            title={title}
            isEdited={wasEdited || edits.length > 0}
          />
        </CardPart>
        {isPending ? (
          <>
            <CardPart key={`${mode} fields`} ref={fieldsRef} className="mt-4">
              {editsHere ? editor : <ApprovalCalls calls={calls} />}
            </CardPart>
            {failureLine && (
              <CardPart key={failure.text} className="mt-3">
                {failureLine}
              </CardPart>
            )}
            <GuardedButtons
              // The other buttons come up under the finger that asked for them
              key={`${mode} buttons`}
              version={failures}
              className="mt-3 flex flex-wrap items-center gap-2"
            >
              {editsHere ? (
                <EditButtons {...buttons} onCancel={handleCancel} />
              ) : (
                <ApprovalButtons
                  {...buttons}
                  onSkip={() => decide("deny", edits)}
                  onEdit={isEditable ? handleEdit : undefined}
                  editRef={editRef}
                />
              )}
            </GuardedButtons>
          </>
        ) : (
          <ApprovalOutcome
            approval={approval}
            calls={calls}
            draws={wasDecidedHere}
          />
        )}
      </RequestCard>
      {usesSheet && (
        // Swiping it away keeps the changes, only Cancel drops them
        <EditSheet
          open={wantsEdit && (isPending || wasPending)}
          isAtHand={isSheetAtHand}
          onOpenChange={setWantsEdit}
          title={title}
          failure={failureLine}
          version={failures}
          buttons={<EditButtons {...buttons} onCancel={handleCancel} />}
        >
          {editor}
        </EditSheet>
      )}
    </>
  );
}
