"use client";

import { useEffect, useRef } from "react";
import { ArrowUp } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { useAskAssistant } from "../../_components/use-ask-assistant";

interface CrewAskFormProps {
  name: string;
  task: string;
  onTaskChange: (task: string) => void;
  /** Escape was pressed. */
  onClose: () => void;
  /** It was sent, or left without a word in it. */
  onLeave: () => void;
}

export function CrewAskForm({
  name,
  task,
  onTaskChange,
  onClose,
  onLeave,
}: CrewAskFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const onLeaveRef = useRef(onLeave);
  const ask = useAskAssistant();
  const trimmed = task.trim();
  const isEmpty = trimmed === "";

  useEffect(() => {
    formRef.current?.querySelector("input")?.focus();
  }, []);

  useEffect(() => {
    onLeaveRef.current = onLeave;
  });

  // Not on blur: that comes before the click, and what was meant would move away
  useEffect(() => {
    if (!isEmpty) return;
    const handleOutside = ({ target }: MouseEvent | KeyboardEvent) => {
      if (!(target instanceof Node) || !target.isConnected) return;
      if (!formRef.current?.contains(target)) onLeaveRef.current();
    };
    document.addEventListener("click", handleOutside);
    document.addEventListener("keyup", handleOutside);
    return () => {
      document.removeEventListener("click", handleOutside);
      document.removeEventListener("keyup", handleOutside);
    };
  }, [isEmpty]);

  return (
    <form
      ref={formRef}
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (isEmpty) return;
        const isSent = ask({
          text: `@${name} ${trimmed}`,
          action: { type: "crew", name },
        });
        if (!isSent) return;
        onTaskChange("");
        onLeave();
      }}
    >
      <Input
        value={task}
        onChange={(event) => onTaskChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          onClose();
        }}
        placeholder={`Give ${name} a task`}
        aria-label={`Task for ${name}`}
        enterKeyHint="send"
        className="h-11"
      />
      <Button
        type="submit"
        variant="secondary"
        size="icon-touch"
        disabled={isEmpty}
        aria-label={`Send to ${name}`}
      >
        <ArrowUp />
      </Button>
    </form>
  );
}
