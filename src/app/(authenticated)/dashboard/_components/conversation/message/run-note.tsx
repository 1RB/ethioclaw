"use client";

import { useState } from "react";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { useConversationActions } from "../store/use-conversation-actions";
import type { RunNote as Note } from "./get-run-note";

interface RunNoteProps {
  replyId: string;
  note: Note;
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
    <div className="max-w-[40rem] space-y-2 px-1">
      <p className="text-muted-foreground text-detail break-words">
        {note.text}
      </p>
      {note.action && (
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
