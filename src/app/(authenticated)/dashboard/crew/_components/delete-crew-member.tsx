"use client";

import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { lastingClient } from "../../_components/undo/lasting-client";
import { removeWithUndo } from "../../_components/undo/remove-with-undo";

interface DeleteCrewMemberProps {
  id: string;
  name: string;
  onDeleted: () => void;
}

export function DeleteCrewMember({
  id,
  name,
  onDeleted,
}: DeleteCrewMemberProps) {
  const utils = trpc.useUtils();

  const handleDelete = () => {
    removeWithUndo({
      id,
      message: `${name} removed`,
      commit: () => lastingClient.assistant.deleteCrewMember.mutate({ id }),
      onCommitted: () => void utils.assistant.listCrew.invalidate(),
    });
    onDeleted();
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="touch"
      className="text-destructive hover:text-destructive -mx-4"
      onClick={handleDelete}
    >
      Remove from crew
    </Button>
  );
}
