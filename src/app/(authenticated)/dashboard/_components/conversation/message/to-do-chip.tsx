"use client";

import { Button } from "~/components/ui/button";
import { useConversation } from "../store/use-conversation";
import { useConversationActions } from "../store/use-conversation-actions";
import { Receipt } from "./receipt";

interface ToDoChipProps {
  suggestionId: string | null;
  title: string;
  label: string;
}

/** Something the assistant offers to do. One tap says it for the user. */
export function ToDoChip({ suggestionId, title, label }: ToDoChipProps) {
  const { send } = useConversationActions();
  const isOpen = useConversation(
    ({ openSuggestionIds }) =>
      suggestionId !== null && openSuggestionIds.includes(suggestionId),
  );
  if (!suggestionId) return <Receipt text={title} isFailed={false} />;

  return (
    <div className="border-border rounded-bubble flex w-fit max-w-full flex-wrap items-center gap-x-3 gap-y-1 border py-1 pr-1 pl-3.5">
      <p className="text-row min-w-0 py-1.5 break-words">{title}</p>
      {isOpen ? (
        <Button
          variant="secondary"
          size="touch"
          className="rounded-full"
          onClick={() =>
            send({
              text: label,
              action: { type: "suggestion", id: suggestionId },
            })
          }
        >
          {label}
        </Button>
      ) : (
        <p className="text-muted-foreground text-detail flex h-11 items-center pr-3">
          No longer open
        </p>
      )}
    </div>
  );
}
