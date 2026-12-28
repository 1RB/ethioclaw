"use client";

import { useState } from "react";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";

const MAX_CHARS = 2_000;

interface HandBackNoteProps {
  isBusy: boolean;
  onCancel: () => void;
  onDone: (note: string) => void;
}

/** A few words for the assistant, to go along when the browser goes back. */
export function HandBackNote({ isBusy, onCancel, onDone }: HandBackNoteProps) {
  const [note, setNote] = useState("");
  return (
    <form
      className="w-full space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        onDone(note);
      }}
    >
      <Textarea
        autoFocus
        value={note}
        maxLength={MAX_CHARS}
        aria-label="A note for the assistant"
        placeholder="What should I know or do next?"
        onChange={(event) => setNote(event.target.value)}
        className="rounded-control max-h-40 text-base shadow-none md:text-base"
      />
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="touch"
          className="rounded-full"
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="touch"
          disabled={isBusy}
          className="rounded-full max-lg:flex-1"
        >
          Hand back
        </Button>
      </div>
    </form>
  );
}
