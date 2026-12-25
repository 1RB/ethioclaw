"use client";

import { useEffect, useRef, useState } from "react";
import {
  ApprovalButtons,
  EditButtons,
} from "~/app/(authenticated)/dashboard/_components/approval/approval-buttons";
import { ApprovalField } from "~/app/(authenticated)/dashboard/_components/approval/approval-field";
import { ApprovalHeader } from "~/app/(authenticated)/dashboard/_components/approval/approval-header";
import { ApprovalStateLine } from "~/app/(authenticated)/dashboard/_components/approval/approval-state";
import { GuardedButtons } from "~/app/(authenticated)/dashboard/_components/approval/guarded-buttons";
import {
  CardPart,
  RequestCard,
} from "~/app/(authenticated)/dashboard/_components/approval/request-card";
import type { CardCatState } from "~/components/cat/card-cat";
import { Textarea } from "~/components/ui/textarea";
import type { CardItem } from "./chat-state";
import { CARDS, type CardStatus } from "./sample-script";
import { SETTLE_MS } from "./use-sample-chat";

interface SampleCardProps {
  item: CardItem;
  isNew: boolean;
  isEditing: boolean;
  onEdit: (isEditing: boolean) => void;
  onDecide: (isApproved: boolean, body: string) => void;
}

/** In the app a no takes at least this long too, and the cat lets go meanwhile. */
const SKIP_MS = 140;
const PLEASED_MS = 150;

const STOPPED: Partial<Record<CardStatus, string>> = {
  skipped: "Skipped",
  withdrawn: "Withdrawn, you changed your message",
  replaced: "Replaced",
};

const CATS: Record<CardStatus, CardCatState> = {
  pending: "waiting",
  working: "letting-go",
  done: "done",
  skipped: "skipped",
  withdrawn: "skipped",
  replaced: "skipped",
};

const toField = (label: string, value: string) => ({
  label,
  value,
  isCode: false,
  leaves: [],
});

/** The app's approval card with its cat, from waiting until it was sent, skipped or replaced. */
export function SampleCard({
  item,
  isNew,
  isEditing: wantsEdit,
  onEdit,
  onDecide,
}: SampleCardProps) {
  const { card, status, body } = item;
  const { app, title, fields, verb, done } = CARDS[card];
  const [draft, setDraft] = useState(body);
  const [isSkipping, setIsSkipping] = useState(false);
  const [wasEdited, setWasEdited] = useState(false);
  const [isPleased, setIsPleased] = useState(false);
  const editRef = useRef<HTMLButtonElement>(null);
  const isPending = status === "pending";
  const isWorking = status === "working";
  const isOpen = isPending || isWorking;
  const getCat = (): CardCatState => {
    if (isPending && isSkipping) return "skipping";
    return isWorking && isPleased ? "pleased" : CATS[status];
  };
  const isEditing = wantsEdit && isPending;
  const wasDecidedHere = status === "done" || status === "skipped";
  const stopped = STOPPED[status];
  if (isEditing && !wasEdited) setWasEdited(true);

  // As in the app, the cat is pleased right before the card closes
  useEffect(() => {
    if (!isWorking) return;
    const timer = setTimeout(() => setIsPleased(true), SETTLE_MS - PLEASED_MS);
    return () => clearTimeout(timer);
  }, [isWorking]);

  const skip = () => {
    setIsSkipping(true);
    setTimeout(() => onDecide(false, body), SKIP_MS);
  };

  const wasEditingRef = useRef(false);
  useEffect(() => {
    if (wasEditingRef.current && !isEditing && isPending) {
      editRef.current?.focus({ preventScroll: true });
    }
    wasEditingRef.current = isEditing;
  }, [isEditing, isPending]);

  const mode = isEditing ? "edit" : "decide";
  const buttons = {
    verb,
    deciding: isSkipping
      ? ("deny" as const)
      : isPending
        ? null
        : ("approve" as const),
    onApprove: () => onDecide(true, draft),
  };

  return (
    <div className="my-1.5 w-full">
      <RequestCard
        title={title}
        shape={isOpen ? mode : "decided"}
        isAnswer={wasDecidedHere || (isOpen && wasEdited)}
        cat={getCat()}
        hasEntrance={isNew}
        isDecidedHere={wasDecidedHere}
      >
        <CardPart key="header">
          <ApprovalHeader
            app={app}
            title={title}
            isEdited={item.isEdited || (isPending && draft !== body)}
          />
        </CardPart>
        {isOpen ? (
          <>
            <CardPart key={`${mode} fields`} className="mt-4">
              <dl className="space-y-2.5">
                {fields.map(({ label, value }) => (
                  <ApprovalField key={label} {...toField(label, value)} />
                ))}
                {isEditing ? (
                  <div>
                    <dt className="text-muted-foreground text-detail">Body</dt>
                    <dd>
                      <Textarea
                        autoFocus
                        aria-label="Body"
                        rows={3}
                        value={draft}
                        onChange={({ target }) => setDraft(target.value)}
                        className="mt-1 resize-none text-base"
                      />
                    </dd>
                  </div>
                ) : (
                  body && <ApprovalField {...toField("Body", draft)} />
                )}
              </dl>
            </CardPart>
            <GuardedButtons
              key={`${mode} buttons`}
              className="mt-3 flex flex-wrap items-center gap-2"
            >
              {isEditing ? (
                <EditButtons
                  {...buttons}
                  onCancel={() => {
                    setDraft(body);
                    onEdit(false);
                  }}
                />
              ) : (
                <ApprovalButtons
                  {...buttons}
                  onSkip={skip}
                  onEdit={body ? () => onEdit(true) : undefined}
                  editRef={editRef}
                />
              )}
            </GuardedButtons>
          </>
        ) : (
          <CardPart key="outcome">
            <ApprovalStateLine
              kind={stopped ? "stopped" : "done"}
              text={stopped ?? done}
              draws={wasDecidedHere}
            />
          </CardPart>
        )}
      </RequestCard>
    </div>
  );
}
