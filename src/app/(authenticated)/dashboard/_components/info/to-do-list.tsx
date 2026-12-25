"use client";

import { useState } from "react";
import { trpc } from "~/clients/trpc";
import type { RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { GroupedList } from "../shell/grouped-list";
import { lastingClient } from "../undo/lasting-client";
import { removeWithUndo } from "../undo/remove-with-undo";
import { useRemovedIds } from "../undo/use-removed-ids";
import { useAskAssistant } from "../use-ask-assistant";
import { InfoSection } from "./info-section";
import { ToDoItem } from "./to-do-item";

type Suggestion =
  RouterOutputs["assistant"]["getOverview"]["suggestions"][number];

const INITIAL_COUNT = 3;

export function ToDoList({ suggestions }: { suggestions: Suggestion[] }) {
  const [showAll, setShowAll] = useState(false);
  const askAssistant = useAskAssistant();
  const utils = trpc.useUtils();
  const removedIds = useRemovedIds(({ ids }) => ids);
  const open = suggestions.filter(({ id }) => !removedIds.has(id));

  if (open.length === 0) return null;

  const handleRun = ({ id, actionLabel }: Suggestion) => {
    useRemovedIds.getState().hide(id);
    askAssistant({ text: actionLabel, action: { type: "suggestion", id } });
  };

  const handleDismiss = ({ id }: Suggestion) =>
    removeWithUndo({
      id,
      message: "To-do dismissed",
      commit: () =>
        lastingClient.assistant.resolveSuggestion.mutate({
          id,
          status: "dismissed",
        }),
      onCommitted: () => void utils.assistant.getOverview.invalidate(),
    });

  return (
    <InfoSection title="To-dos" count={open.length}>
      <GroupedList>
        {(showAll ? open : open.slice(0, INITIAL_COUNT)).map((suggestion) => (
          <ToDoItem
            key={suggestion.id}
            suggestion={suggestion}
            onRun={() => handleRun(suggestion)}
            onDismiss={() => handleDismiss(suggestion)}
          />
        ))}
      </GroupedList>
      {open.length > INITIAL_COUNT && (
        <Button
          variant="ghost"
          size="touch"
          className="mt-1"
          aria-expanded={showAll}
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? "Show fewer" : `Show ${open.length - INITIAL_COUNT} more`}
        </Button>
      )}
    </InfoSection>
  );
}
