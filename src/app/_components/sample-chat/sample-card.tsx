"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Minus } from "lucide-react";
import { LogoImage } from "~/components/core/logo-image";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { cn } from "~/lib/utils";
import type { CardItem } from "./chat-state";
import { SampleCardField } from "./sample-card-field";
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

const BUTTON =
  "h-auto min-h-11 rounded-[0.75em] px-[1em] py-[0.5em] text-[1em] leading-[1.4]";

/** The app's approval card, from waiting until it was sent, skipped or replaced. */
export function SampleCard({
  item,
  isNew,
  isEditing,
  onEdit,
  onDecide,
}: SampleCardProps) {
  const { card, status, body } = item;
  const { slug, app, title, fields, verb, working, done } = CARDS[card];
  const [draft, setDraft] = useState(body);
  const cardRef = useRef<HTMLElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const isPending = status === "pending";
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
    <article
      ref={cardRef}
      tabIndex={-1}
      aria-label={title}
      className={cn(
        "border-border bg-card my-1.5 w-full max-w-[34em] rounded-[1.25em] border p-[1em] outline-none",
        isNew && "animate-bubble-in",
        stopped && "text-muted-foreground",
      )}
    >
      <p className="text-muted-foreground flex items-center gap-[0.5em]">
        <LogoImage
          slug={slug}
          width={32}
          height={32}
          className="size-[1.125em]"
        />
        <span className="text-[0.8125em]">{app}</span>
        {(item.isEdited || (isPending && draft !== body)) && (
          <span className="ml-auto text-[0.8125em]">Edited by you</span>
        )}
      </p>
      <h3 className="mt-[0.5em] leading-snug tracking-[-0.01em] text-pretty">
        {title}
      </h3>
      {isPending || status === "working" ? (
        <>
          <dl className="mt-[0.75em] space-y-[0.4em]">
            {fields.map(({ label, value }) => (
              <SampleCardField key={label} label={label}>
                {value}
              </SampleCardField>
            ))}
            {body && (
              <div className="pt-[0.6em] leading-[1.5] [overflow-wrap:anywhere]">
                <dt className="sr-only">Message</dt>
                <dd>
                  {isEditing ? (
                    <textarea
                      autoFocus
                      aria-label="Message"
                      rows={3}
                      value={draft}
                      onChange={({ target }) => setDraft(target.value)}
                      className="border-input focus-visible:ring-ring -mx-[0.4em] -my-px block field-sizing-content w-[calc(100%+0.8em)] resize-none rounded-[0.4em] border bg-transparent px-[calc(0.4em-1px)] text-[1em]! outline-none focus-visible:ring-2"
                    />
                  ) : (
                    draft
                  )}
                </dd>
              </div>
            )}
          </dl>
          <div className="mt-[1em] flex flex-wrap gap-[0.5em]">
            <Button
              className={cn(BUTTON, "min-w-32 flex-1 md:min-w-36 md:flex-none")}
              disabled={!isPending}
              onClick={() => decide(true)}
            >
              {!isPending && <Spinner />}
              {isPending ? verb : working}
            </Button>
            {isEditing ? (
              <Button
                variant="ghost"
                className={BUTTON}
                onClick={() => {
                  setDraft(body);
                  onEdit(false);
                }}
              >
                Cancel
              </Button>
            ) : (
              <>
                {body && (
                  <Button
                    ref={editRef}
                    variant="outline"
                    className={BUTTON}
                    disabled={!isPending}
                    onClick={() => onEdit(true)}
                  >
                    Edit
                  </Button>
                )}
                <Button
                  variant="ghost"
                  className={BUTTON}
                  disabled={!isPending}
                  onClick={() => decide(false)}
                >
                  Skip
                </Button>
              </>
            )}
          </div>
        </>
      ) : (
        <p className="text-muted-foreground mt-[0.4em] flex items-center gap-[0.5em]">
          {stopped ? (
            <Minus aria-hidden className="size-[1em] shrink-0" />
          ) : (
            <Check aria-hidden className="size-[1em] shrink-0" />
          )}
          <span className="min-w-0 [overflow-wrap:anywhere]">
            {stopped ?? done}
          </span>
        </p>
      )}
    </article>
  );
}
