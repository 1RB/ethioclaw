"use client";

import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { CornerDownLeft, Delete } from "lucide-react";
import { Button } from "~/components/ui/button";
import { getTypingSteps } from "./get-typing-steps";
import type { StepQueue } from "./step-queue";

export interface TypeBarHandle {
  /** They pressed somewhere else, where the words so far don't stand. */
  startOver: () => void;
}

interface TypeBarProps {
  steps: StepQueue;
  ref?: Ref<TypeBarHandle>;
}

/**
 * Types on the page from a phone. Whatever happens in this field, also by the
 * phone's own corrections, happens at once in the field that was tapped there.
 */
export function TypeBar({ steps, ref }: TypeBarProps) {
  const [text, setText] = useState("");
  const typedRef = useRef("");
  const inputRef = useRef<HTMLInputElement>(null);

  const startOver = () => {
    typedRef.current = "";
    setText("");
  };
  useImperativeHandle(ref, () => ({ startOver }));

  const handleChange = (next: string) => {
    steps.add(...getTypingSteps(typedRef.current, next));
    typedRef.current = next;
    setText(next);
  };
  const press = (key: "Enter" | "Backspace") => {
    if (key === "Backspace" && text) {
      return handleChange([...text].slice(0, -1).join(""));
    }
    steps.add({ type: "key", key });
    startOver();
  };

  return (
    <div className="bg-background/70 ring-border rounded-field flex h-12 items-center ring-1 ring-inset">
      <input
        ref={inputRef}
        value={text}
        aria-label="Type on the page"
        placeholder="Tap a field, then type here"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        onChange={(event) => handleChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          const isErasing = event.key === "Backspace" && text === "";
          if (event.key !== "Enter" && !isErasing) return;
          event.preventDefault();
          press(isErasing ? "Backspace" : "Enter");
        }}
        className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent pl-4 text-base outline-none"
      />
      {(
        [
          ["Backspace", "Delete a letter", Delete],
          ["Enter", "Press Enter", CornerDownLeft],
        ] as const
      ).map(([key, label, Icon]) => (
        <Button
          key={key}
          type="button"
          variant="ghost"
          size="icon-touch"
          aria-label={label}
          className="text-muted-foreground rounded-full"
          // The keyboard stays up
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => press(key)}
        >
          <Icon />
        </Button>
      ))}
    </div>
  );
}
