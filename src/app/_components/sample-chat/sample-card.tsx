"use client";

import { useEffect, useRef, useState } from "react";
import {
  ApprovalButtons,
  OK_BUTTON,
} from "~/app/(authenticated)/dashboard/_components/approval/approval-buttons";
import { ApprovalField } from "~/app/(authenticated)/dashboard/_components/approval/approval-field";
import { ApprovalHeader } from "~/app/(authenticated)/dashboard/_components/approval/approval-header";
import { ApprovalStateLine } from "~/app/(authenticated)/dashboard/_components/approval/approval-state";
import { GuardedButtons } from "~/app/(authenticated)/dashboard/_components/approval/guarded-buttons";
import { CatPerch } from "~/components/cat/cat-perch";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { cn } from "~/lib/utils";
import type { CardItem } from "./chat-state";
import { getCardCat } from "./get-card-cat";
import { CARDS, type CardStatus } from "./sample-script";

interface SampleCardProps {
  item: CardItem;
  isNew: boolean;
  isEditing: boolean;
  onEdit: (isEditing: boolean) => void;
  onDecide: (isApproved: boolean, body: string) => void;
}

const STOPPED: Partial<Record<CardStatus, string>> = {
  skipped: "Skipped",
  withdrawn: "Withdrawn, you changed your message",
  replaced: "Replaced",
};

const toField = (label: string, value: string) => ({
  label,
  value,
  isCode: false,
  leaves: [],
});

/** The app's approval card and its cat, from waiting until it was sent, skipped or replaced. */
export function SampleCard({
  item,
  isNew,
  isEditing,
  onEdit,
  onDecide,
}: SampleCardProps) {
  const { card, status, body } = item;
  const { app, title, fields, verb, done } = CARDS[card];
  const [draft, setDraft] = useState(body);
  const cardRef = useRef<HTMLElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const isPending = status === "pending";
  const isOpen = isPending || status === "working";
  const stopped = STOPPED[status];

  const decide = (isApproved: boolean) => {
    cardRef.current?.focus({ preventScroll: true });
    onDecide(isApproved, isApproved ? draft : body);
  };

  const wasEditingRef = useRef(false);
  useEffect(() => {
    if (wasEditingRef.current && !isEditing && isPending) {
      editRef.current?.focus({ preventScroll: true });
    }
    wasEditingRef.current = isEditing;
  }, [isEditing, isPending]);

  return (
    <div className="my-1.5 w-full">
      <CatPerch {...getCardCat(item, isEditing)} hasEntrance={isNew} />
      <article
        ref={cardRef}
        tabIndex={-1}
        aria-label={title}
        className={cn(
          "border-border bg-card rounded-panel @container w-full min-w-0 border p-4 outline-none",
          isNew && "animate-bubble-in",
          // For the paw
          isOpen && "pt-6",
        )}
      >
        <ApprovalHeader
          app={app}
          title={title}
          isEdited={item.isEdited || (isPending && draft !== body)}
        />
        {isOpen ? (
          <>
            <dl className="mt-4 space-y-2.5">
              {fields.map(({ label, value }) => (
                <ApprovalField key={label} {...toField(label, value)} />
              ))}
              {isEditing && isPending ? (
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
            <GuardedButtons
              key={isEditing ? "edit" : "decide"}
              className="mt-3 flex flex-wrap items-center gap-2"
            >
              {isEditing && isPending ? (
                <>
                  <Button
                    variant="ghost"
                    size="touch"
                    onClick={() => {
                      setDraft(body);
                      onEdit(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="touch"
                    className={cn(OK_BUTTON, "min-w-0 flex-1")}
                    onClick={() => decide(true)}
                  >
                    {verb}
                  </Button>
                </>
              ) : (
                <ApprovalButtons
                  verb={verb}
                  deciding={isPending ? null : "approve"}
                  onApprove={() => decide(true)}
                  onSkip={() => decide(false)}
                  onEdit={body ? () => onEdit(true) : undefined}
                  editRef={editRef}
                />
              )}
            </GuardedButtons>
          </>
        ) : (
          <ApprovalStateLine
            kind={stopped ? "stopped" : "done"}
            text={stopped ?? done}
          />
        )}
      </article>
    </div>
  );
}
