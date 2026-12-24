"use client";

import { useState } from "react";
import type { RouterInputs, RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { usePendingPromptStore } from "../pending-prompt-store";
import { useAskAssistant } from "../use-ask-assistant";
import { HomeSection } from "./home-section";
import { ToDoItem } from "./to-do-item";
import { useResolveSuggestion } from "./use-resolve-suggestion";

type Suggestion = RouterOutputs["assistant"]["getHome"]["suggestions"][number];
type Resolution = RouterInputs["assistant"]["resolveSuggestion"];

const INITIAL_COUNT = 5;

export function ToDoList({ suggestions }: { suggestions: Suggestion[] }) {
  const [showAll, setShowAll] = useState(false);
  const askAssistant = useAskAssistant();
  const resolveSuggestion = useResolveSuggestion();
  const { prompts, remove } = usePendingPromptStore();

  if (suggestions.length === 0) return null;

  const resolve = async (resolution: Resolution) => {
    try {
      await resolveSuggestion.mutateAsync(resolution);
    } catch {
      // The hook already restored the to-do and told the user
    }
  };

  const getQueued = (id: string) => prompts.find((p) => p.suggestionId === id);

  const handleDismiss = (id: string) => {
    const queued = getQueued(id);
    if (queued) remove(queued.id);
    void resolve({ id, status: "dismissed" });
  };

  return (
    <HomeSection title="To-dos" count={suggestions.length}>
      <ul className="divide-border border-border divide-y border-y">
        {(showAll ? suggestions : suggestions.slice(0, INITIAL_COUNT)).map(
          (suggestion) => (
            <ToDoItem
              key={suggestion.id}
              suggestion={suggestion}
              isQueued={getQueued(suggestion.id) !== undefined}
              // Chat marks it done once the prompt is actually sent.
              onRun={() => 
                askAssistant({
                  text: suggestion.prompt,
                  action: { type: "suggestion", id: suggestion.id },
                })
              }
              onDismiss={() => handleDismiss(suggestion.id)}
            />
          ),
        )}
      </ul>
      {suggestions.length > INITIAL_COUNT && (
        <Button
          variant="ghost"
          className="mt-3 h-11 md:h-9"
          aria-expanded={showAll}
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? "Show fewer" : `Show all ${suggestions.length}`}
        </Button>
      )}
    </HomeSection>
  );
}
