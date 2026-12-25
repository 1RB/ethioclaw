"use client";

import { useState } from "react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { Spinner } from "~/components/ui/spinner";
import { useConversationActions } from "../store/use-conversation-actions";
import type { RunNote as Note } from "./get-run-note";

interface RunNoteProps {
  replyId: string;
  /** Null while it is still being stopped. */
  note: Note | null;
}

/** Says when a reply isn't the whole answer, and offers the way on. */
export function RunNote({ replyId, note }: RunNoteProps) {
  const { retry } = useConversationActions();
  const [isRetrying, setIsRetrying] = useState(false);

  const handleRetry = async () => {
    setIsRetrying(true);
    await retry(replyId);
    setIsRetrying(false);
  };

  return (
    // Room for the button that mostly follows, so the thread moves once
    <div className={cn("max-w-[40rem] space-y-2 px-1", !note && "min-h-18")}>
      <div role="status">
        <p
          key={note?.text}
          className="text-muted-foreground text-detail break-words transition-opacity duration-120 starting:opacity-0"
        >
          {note?.text ?? "Stopping…"}
        </p>
      </div>
      {note?.action && (
        <Button
          variant="outline"
          size="touch"
          disabled={isRetrying}
          onClick={() => void handleRetry()}
        >
          {isRetrying && <Spinner />}
          {note.action}
        </Button>
      )}
    </div>
  );
}
