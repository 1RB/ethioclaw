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
import { ApprovalDetails } from "./approval-details";
import { ApprovalEditor } from "./approval-editor";
import { ApprovalHeader } from "./approval-header";
import { ApproveButton } from "./approve-button";
import { CoveredSiteNote } from "./covered-site-note";
import { getOnlySite } from "./describe-sites";
import { describeVerb } from "./describe-verb";
import { editInput } from "./edit-input";
import { getCardCalls } from "./get-card-calls";
import { getCoveredSite } from "./get-covered-site";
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

/** A tap this soon was still meant for what stood there before. */
const CHANGED_MS = 400;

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
  const changedAtRef = useRef(-Infinity);
  const isCramped = useMediaQuery("(width < 64rem), (pointer: coarse)");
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
  const isPrivate = privateInputs.length > 0;
  const coveredSite = getCoveredSite(toolName, input);
  // Beside the card, so that what is still to be typed there stays in sight
  const usesSheet = isCramped || isPrivate;
  const isInPlace = isEditing && !usesSheet;
  const verb = isPrivate ? "Continue" : describeVerb(slugs, calls.length);
  // One tap away: the card itself only asks for what is missing
  const otherFields = calls.flatMap(({ fields, details }) =>
    [...fields, ...details].filter(
      ({ leaves }) =>
        !privateInputs.some(({ field }) =>
          leaves.some(({ key }) => key.join() === `fields,${field},value`),
        ),
    ),
  );
  // A changed text may leave the assistant's sentence behind
  const title =
    edits.length > 0 ? describeEditedCall(slugs, editedInput) : approval.title;
  const isEditable = calls.some(({ fields }) =>
    fields.some(({ leaves }) => leaves.some((leaf) => leaf.isEditable)),
  );

  const handleChange = (edit: ApprovalEdit) =>
    setDraft(id, [...edits.filter((other) => !isSamePlace(other, edit)), edit]);
  const show = (isEditor: boolean) => {
    changedAtRef.current = performance.now();
    setIsEditing(isEditor);
  };
  const isSettled = () => performance.now() - changedAtRef.current > CHANGED_MS;
  const handleDecide = (decision: "approve" | "deny") => {
    if (!isSettled()) return;
    onDecide();
    void decide(decision, { edits, secrets, shouldRemember });
  };
  // In place, the button that was pressed goes away with the focus on it
  const handleEdit = () => {
    if (!isSettled()) return;
    flushSync(() => show(true));
    fieldsRef.current
      ?.querySelector("textarea")
      ?.focus({ preventScroll: true });
  };
  const handleCancel = () => {
    if (!isSettled()) return;
    flushSync(() => {
      clearDraft(id);
      show(false);
    });
    editRef.current?.focus({ preventScroll: true });
  };

  const editor = <ApprovalEditor calls={calls} onChange={handleChange} />;
  const approveButton = (
    <ApproveButton
      verb={verb}
      isApproving={deciding === "approve"}
      isDisabled={deciding !== null || isMissing}
      onApprove={() => handleDecide("approve")}
    />
  );
  const cancelButton = (
    <Button
      variant={isInPlace ? "outline" : "ghost"}
      size="touch"
      // As wide as Edit and Skip together, which it takes the place of
      className={isInPlace ? "min-w-34" : undefined}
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
        site={getOnlySite(privateInputs) ?? undefined}
      />
      <div ref={fieldsRef} className="mt-4">
        {isInPlace ? (
          editor
        ) : isPrivate ? (
          <PrivateFields
            inputs={privateInputs}
            values={privateValues}
            isDisabled={deciding !== null}
          />
        ) : (
          <ApprovalCalls calls={calls} />
        )}
      </div>
      {coveredSite && <CoveredSiteNote site={coveredSite} />}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {isInPlace ? (
          <>
            {approveButton}
            {cancelButton}
          </>
        ) : (
          <ApprovalButtons
            verb={verb}
            deciding={deciding}
            isIncomplete={isMissing}
            onApprove={() => handleDecide("approve")}
            onSkip={() => handleDecide("deny")}
            onEdit={isEditable && !isPrivate ? handleEdit : undefined}
            editRef={editRef}
          />
        )}
      </div>
      {isPrivate && (
        <div className="mt-1 -mb-2">
          <ApprovalDetails label="Details" fields={otherFields} isQuiet>
            {isEditable && (
              <Button
                ref={editRef}
                variant="outline"
                size="touch"
                className="mb-2"
                disabled={deciding !== null}
                onClick={handleEdit}
              >
                Edit
              </Button>
            )}
          </ApprovalDetails>
        </div>
      )}
      {usesSheet && (
        // Swiping it away keeps the changes, only Cancel drops them
        <ResponsiveSheet
          open={isEditing}
          onOpenChange={show}
          title={title}
          size="full"
          footer={
            <div className="flex w-full gap-2">
              {cancelButton}
              {isPrivate ? (
                <Button
                  size="touch"
                  className="min-w-0 flex-1"
                  onClick={() => show(false)}
                >
                  Done
                </Button>
              ) : (
                approveButton
              )}
            </div>
          }
        >
          {editor}
        </ResponsiveSheet>
      )}
    </>
  );
}
