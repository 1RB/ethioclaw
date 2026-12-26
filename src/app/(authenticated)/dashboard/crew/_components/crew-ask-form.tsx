"use client";

import { useState } from "react";
import { ArrowUp } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { useAskAssistant } from "../../_components/use-ask-assistant";

export function CrewAskForm({ name }: { name: string }) {
  const [task, setTask] = useState("");
  const ask = useAskAssistant();
  const trimmed = task.trim();

  return (
    <form
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!trimmed) return;
        const isSent = ask({
          text: `@${name} ${trimmed}`,
          action: { type: "crew", name },
        });
        if (isSent) setTask("");
      }}
    >
      <Input
        value={task}
        onChange={(event) => setTask(event.target.value)}
        placeholder={`Give ${name} a task`}
        aria-label={`Task for ${name}`}
        className="h-11"
      />
      <Button
        type="submit"
        variant="secondary"
        size="icon"
        className="size-11"
        disabled={!trimmed}
        aria-label={`Send to ${name}`}
      >
        <ArrowUp />
      </Button>
    </form>
  );
}
