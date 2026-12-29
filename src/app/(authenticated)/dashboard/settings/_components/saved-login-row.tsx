"use client";

import { Trash2 } from "lucide-react";
import { trpc, type RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { lastingClient } from "../../_components/undo/lasting-client";
import { removeWithUndo } from "../../_components/undo/remove-with-undo";
import { CopyMadePassword } from "./copy-made-password";
import { getSiteName } from "./get-site-name";

interface SavedLoginRowProps {
  login: RouterOutputs["assistant"]["listSavedLogins"][number];
}

export function SavedLoginRow({
  login: { id, origin, username, isRejected, isMade },
}: SavedLoginRowProps) {
  const utils = trpc.useUtils();
  const site = getSiteName(new URL(origin).host);

  const handleDelete = () =>
    removeWithUndo({
      id,
      message: "Login deleted",
      commit: () => lastingClient.assistant.deleteSavedLogin.mutate({ id }),
      onCommitted: () => void utils.assistant.listSavedLogins.invalidate(),
    });

  return (
    <li className="flex items-center justify-between gap-3 px-4 py-2.5">
      <div className="min-w-0">
        <p className="text-row truncate font-medium">{site}</p>
        {username && (
          <p className="text-muted-foreground text-detail truncate">
            {username}
          </p>
        )}
        {isRejected && (
          <p className="text-destructive text-detail">
            This password didn&apos;t work
          </p>
        )}
      </div>
      <div className="-mr-2 flex shrink-0">
        {isMade && <CopyMadePassword id={id} site={site} />}
        <Button
          variant="ghost"
          size="icon-touch"
          className="text-muted-foreground"
          aria-label={`Delete the login for ${username ? `${username} on ` : ""}${site}`}
          onClick={handleDelete}
        >
          <Trash2 className="size-4.5" />
        </Button>
      </div>
    </li>
  );
}
