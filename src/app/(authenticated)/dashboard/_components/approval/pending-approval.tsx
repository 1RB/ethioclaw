"use client";

import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { RouterOutputs } from "~/clients/trpc";
import { useMediaQuery } from "~/components/core/use-media-query";
import { Button } from "~/components/ui/button";
import { ResponsiveSheet } from "~/components/ui/responsive-sheet";
import type { ApprovalEdit } from "~/server/api/routers/assistant/decideApproval.schema";
import { describeEditedCall } from "~/server/api/routers/trustclaw/agent/approvals/describe-edited-call";
import { useCardDrafts } from "../conversation/store/use-card-drafts";
import { ApprovalButtons } from "./approval-buttons";
import { ApprovalCalls } from "./approval-calls";
import { ApprovalEditor } from "./approval-editor";
import { ApprovalHeader } from "./approval-header";
import { describeVerb } from "./describe-verb";
import { editInput } from "./edit-input";
import { getCardCalls } from "./get-card-calls";
import { getPrivateFields } from "./get-private-fields";
import { PrivateFields } from "./private-fields";
import { useDecideApproval, type Decision } from "./use-decide-approval";
import { usePrivateValues } from "./use-private-values";

interface PendingApprovalProps {
  approval: RouterOutputs["assistant"]["getApproval"];
  /** At once, before the answer is saved. */
  onDecide: () => void;
  onDecided?: (decision: Decision) => void;
}

const NO_EDITS: ApprovalEdit[] = [];

const isSamePlace = (a: ApprovalEdit, b: ApprovalEdit) =>
  a.call === b.call && a.key.join("\n") === b.key.join("\n");

export function PendingApproval({
  approval,
  onDecide,
  onDecided,
}: PendingApprovalProps) {
  const {
    id,
    slugs,
    toolName,
    input,
    inputHash,
    app,
    wasEdited,
    savedOrigins,
  } = approval;
  const fieldsRef = useRef<HTMLDivElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const usesSheet = useMediaQuery("(width < 64rem), (pointer: coarse)");
  const edits = useCardDrafts(({ drafts }) => drafts[id]) ?? NO_EDITS;
  const { setDraft, clearDraft } = useCardDrafts.getState();
  const { decide, deciding } = useDecideApproval({ id, inputHash, onDecided });

  const editedInput = useMemo(() => editInput(input, edits), [input, edits]);
  const calls = useMemo(
    () => getCardCalls(slugs, toolName, editedInput),
    [slugs, toolName, editedInput],
  );
  const privateInputs = useMemo(
    () => getPrivateFields(toolName, input),
    [toolName, input],
  );
  const privateValues = usePrivateValues(privateInputs, savedOrigins);
  const { isMissing, secrets, shouldRemember } = privateValues;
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
    void decide(decision, { edits, secrets, shouldRemember });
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
      className="min-w-0 flex-1"
      disabled={deciding !== null || isMissing}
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
      {privateInputs.length > 0 && (
        <PrivateFields
          inputs={privateInputs}
          values={privateValues}
          isDisabled={deciding !== null}
        />
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {isEditing && !usesSheet ? (
          <>
            {cancelButton}
            {approveButton}
          </>
        ) : (
          <ApprovalButtons
            verb={describeVerb(slugs, calls.length)}
            deciding={deciding}
            isIncomplete={isMissing}
            onApprove={() => handleDecide("approve")}
            onSkip={() => handleDecide("deny")}
            onEdit={isEditable ? handleEdit : undefined}
            editRef={editRef}
          />
        )}
      </div>
      {usesSheet && (
        // Swiping it away keeps the changes, only Cancel drops them
        <ResponsiveSheet
          open={isEditing}
          onOpenChange={setIsEditing}
          title={title}
          size="full"
          footer={
            <div className="flex w-full gap-2">
              {cancelButton}
              {approveButton}
            </div>
          }
        >
          {editor}
        </ResponsiveSheet>
      )}
    </>
  );
}
