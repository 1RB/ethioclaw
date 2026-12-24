"use client";

import { ChevronRight } from "lucide-react";
import { useAskAssistant } from "../use-ask-assistant";

const EXAMPLES = [
  {
    title: "Habit tracker",
    detail: "A daily checklist for three habits",
    prompt:
      "Build a habit tracker panel on my Home screen: a checklist with three simple daily habits to start with, and progress for the week. Then ask me which habits I want to change.",
  },
  {
    title: "Week ahead",
    detail: "What's coming up, day by day",
    prompt:
      "Build a panel on my Home screen called Week ahead that lists what's coming up over the next seven days. Use my calendar if it's connected, and tell me what to connect if it isn't.",
  },
  {
    title: "Packing list",
    detail: "Tick things off before a trip",
    prompt:
      "Build a packing list panel on my Home screen as a checklist of the essentials for a weekend away. Then ask me where I'm going so you can adjust it.",
  },
];

export function PanelExamples() {
  const askAssistant = useAskAssistant();

  return (
    <ul className="divide-border border-border divide-y border-y">
      {EXAMPLES.map(({ title, detail, prompt }) => (
        <li key={title}>
          <button
            type="button"
            onClick={() => askAssistant({ text: prompt })}
            className="group focus-visible:ring-ring flex min-h-14 w-full items-center gap-4 rounded-md py-3 text-left text-sm outline-none focus-visible:ring-2"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{title}</span>
              <span className="text-muted-foreground block">{detail}</span>
            </span>
            <ChevronRight
              aria-hidden
              className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-colors"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}
