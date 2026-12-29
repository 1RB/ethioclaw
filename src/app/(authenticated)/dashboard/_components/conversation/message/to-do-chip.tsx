"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "~/components/ui/button";
import { useDailyLimit } from "../store/use-daily-limit";
import { useConversation } from "../store/use-conversation";
import { useConversationActions } from "../store/use-conversation-actions";
import { Receipt } from "./receipt";

interface ToDoChipProps {
  suggestionId: string | null;
  title: string;
  label: string;
  /** The full request, by which their message for it is recognised. */
  prompt: string;
}

/** Something the assistant offers to do. One tap says it for the user. */
export function ToDoChip({
  suggestionId,
  title,
  label,
  prompt,
}: ToDoChipProps) {
  const { send } = useConversationActions();
  const isOpen = useConversation(
    ({ openSuggestionIds }) =>
      suggestionId !== null && openSuggestionIds.includes(suggestionId),
  );
  const isClosed = useDailyLimit() !== null;
  const [wasTapped, setWasTapped] = useState(false);
  const isAsked = useConversation(({ messages }) =>
    messages.some(({ note }) => note === prompt),
  );
  if (!suggestionId) return <Receipt text={title} isFailed={false} />;

  return (
    <div className="border-border bg-card rounded-bubble flex w-fit max-w-full flex-wrap items-center gap-x-3 gap-y-1 border py-1 pr-1 pl-3.5">
      <p className="text-row min-w-0 py-1.5 break-words">{title}</p>
      {isOpen ? (
        <Button
          variant="outline"
          size="fit"
          className="rounded-full"
          disabled={isClosed}
          onClick={() => {
            setWasTapped(true);
            send({
              text: label,
              action: { type: "suggestion", id: suggestionId },
            });
          }}
        >
          {label}
        </Button>
      ) : (
        <p className="text-muted-foreground text-detail flex h-11 items-center pr-3 pointer-fine:h-9">
          {isAsked || wasTapped ? (
            <>
              <Check aria-hidden className="mr-1 size-4" />
              Asked
            </>
          ) : (
            "No longer open"
          )}
        </p>
      )}
    </div>
  );
}
