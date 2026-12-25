"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { RouterOutputs } from "~/clients/trpc";
import { useMediaQuery } from "~/components/core/use-media-query";
import { Button } from "~/components/ui/button";
import { ResponsiveSheet } from "~/components/ui/responsive-sheet";
import { cn } from "~/lib/utils";
import type { ApprovalEdit } from "~/server/api/routers/assistant/decideApproval.schema";
import { describeEditedCall } from "~/server/api/routers/trustclaw/agent/approvals/describe-edited-call";
import { useCardDrafts } from "../conversation/store/use-card-drafts";
import { ApprovalButtons, OK_BUTTON } from "./approval-buttons";
import { ApprovalCalls } from "./approval-calls";
import { ApprovalEditor } from "./approval-editor";
import { ApprovalHeader } from "./approval-header";
import type { CardStep } from "./card-step";
import { describeVerb } from "./describe-verb";
import { editInput } from "./edit-input";
import { getCardCalls } from "./get-card-calls";
import { GuardedButtons } from "./guarded-buttons";
import { useDecideApproval, type Decision } from "./use-decide-approval";

interface PendingApprovalProps {
  approval: RouterOutputs["assistant"]["getApproval"];
  /** At once, before the answer is saved. */
  onDecide: () => void;
  onDecided?: (decision: Decision) => void;
  onStep: (step: CardStep) => void;
}

const NO_EDITS: ApprovalEdit[] = [];

const isSamePlace = (a: ApprovalEdit, b: ApprovalEdit) =>
  a.call === b.call && a.key.join("\n") === b.key.join("\n");

export function PendingApproval({
  approval,
  onDecide,
  onDecided,
  onStep,
}: PendingApprovalProps) {
  const { id, slugs, toolName, input, app, wasEdited } = approval;
  const fieldsRef = useRef<HTMLDivElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const usesSheet = useMediaQuery("(width < 64rem), (pointer: coarse)");
  const edits = useCardDrafts(({ drafts }) => drafts[id]) ?? NO_EDITS;
  const { setDraft, clearDraft } = useCardDrafts.getState();
  const { decide, deciding } = useDecideApproval({
    approval,
    onDecided,
  });

  const getStep = (): CardStep => {
    if (deciding) return deciding === "approve" ? "sending" : "skipping";
    return isEditing ? "editing" : "waiting";
  };
  const step = getStep();
  // Before it is painted, so the cat says it in the same frame
  useLayoutEffect(() => onStep(step), [onStep, step]);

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

  const handleChange = (edit: ApprovalEdit) =>
    setDraft(id, [...edits.filter((other) => !isSamePlace(other, edit)), edit]);
  const handleDecide = (decision: "approve" | "deny") => {
    onDecide();
    decide(decision, edits);
  };
  // In place, the button that was pressed goes away with the focus on it
  const handleEdit = () => {
    flushSync(() => setIsEditing(true));
    fieldsRef.current
      ?.querySelector("textarea")
      ?.focus({ preventScroll: true });
  };
  const handleCancel = () => {
    flushSync(() => {
      clearDraft(id);
      setIsEditing(false);
    });
    editRef.current?.focus({ preventScroll: true });
  };

  const editor = <ApprovalEditor calls={calls} onChange={handleChange} />;
  const approveButton = (
    <Button
      size="touch"
      className={cn(OK_BUTTON, "min-w-0 flex-1")}
      disabled={deciding !== null}
      onClick={() => handleDecide("approve")}
    >
      <span className="truncate">{describeVerb(slugs, calls.length)}</span>
    </Button>
  );
  const cancelButton = (
    <Button
      variant="ghost"
      size="touch"
      disabled={deciding !== null}
      onClick={handleCancel}
    >
      Cancel
    </Button>
  );

  return (
    <>
      <ApprovalHeader
        app={app}
        title={title}
        isEdited={wasEdited || edits.length > 0}
      />
      <div ref={fieldsRef} className="mt-4">
        {isEditing && !usesSheet ? editor : <ApprovalCalls calls={calls} />}
      </div>
      <GuardedButtons
        // The other buttons come up under the finger that asked for them
        key={isEditing && !usesSheet ? "edit" : "decide"}
        className="mt-3 flex flex-wrap items-center gap-2"
      >
        {isEditing && !usesSheet ? (
          <>
            {cancelButton}
            {approveButton}
          </>
        ) : (
          <ApprovalButtons
            verb={describeVerb(slugs, calls.length)}
            deciding={deciding}
            onApprove={() => handleDecide("approve")}
            onSkip={() => handleDecide("deny")}
            onEdit={isEditable ? handleEdit : undefined}
            editRef={editRef}
          />
        )}
      </GuardedButtons>
      {usesSheet && (
        // Swiping it away keeps the changes, only Cancel drops them
        <ResponsiveSheet
          open={isEditing}
          onOpenChange={setIsEditing}
          title={title}
          size="full"
          footer={
            <GuardedButtons className="flex w-full gap-2">
              {cancelButton}
              {approveButton}
            </GuardedButtons>
          }
        >
          {editor}
        </ResponsiveSheet>
      )}
    </>
  );
}
