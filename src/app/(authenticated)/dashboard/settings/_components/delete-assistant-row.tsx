"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { trpc } from "~/clients/trpc";
import type { RouterOutputs } from "~/clients/trpc";
import { trpcToastOnError } from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Spinner } from "~/components/ui/spinner";
import { forgetEngine } from "../../_components/conversation/store/engine";

const CONFIRM_TEXT = "delete my assistant";

export function DeleteAssistantRow() {
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const router = useRouter();
  const utils = trpc.useUtils();
  const deleteInstance = trpc.trustclaw.deleteInstance.useMutation({
    onError: trpcToastOnError,
  });

  const canDelete =
    confirmText.trim().toLowerCase() === CONFIRM_TEXT &&
    !deleteInstance.isPending;

  const handleDelete = async () => {
    let result: RouterOutputs["trustclaw"]["deleteInstance"];
    try {
      result = await deleteInstance.mutateAsync();
    } catch {
      // trpcToastOnError already told the user
      return;
    }
    // Or its next request is refused, which would reload the page.
    forgetEngine();
    // Stale, not refetched: this screen's queries have nothing left to load.
    void utils.invalidate(undefined, { refetchType: "none" });
    // The next screen says what is left. It would have to ask Composio again.
    utils.toolkits.getStillConnected.setData(undefined, result);
    router.push("/dashboard");
    router.refresh();
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 grow basis-56">
        <p className="text-row font-medium">Delete assistant</p>
        <p className="text-muted-foreground text-detail mt-0.5 max-w-prose">
          Its messages, memories, crew, tasks and app connections go with it.
        </p>
      </div>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setConfirmText("");
        }}
      >
        <DialogTrigger asChild>
          <Button
            variant="outline"
            size="fit"
            className="text-destructive hover:text-destructive"
            aria-label="Delete assistant"
          >
            Delete…
          </Button>
        </DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogHeader className="pr-0">
            <DialogTitle>Delete your assistant?</DialogTitle>
            <DialogDescription>
              Messages, memories, crew, scheduled tasks, app connections and
              settings are deleted for good. This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              if (canDelete) void handleDelete();
            }}
          >
            <div className="space-y-2">
              <Label
                htmlFor="confirm-delete"
                className="text-row block leading-normal font-normal"
              >
                Type <strong>{CONFIRM_TEXT}</strong> to confirm
              </Label>
              <Input
                id="confirm-delete"
                className="h-11"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                value={confirmText}
                onChange={(event) => setConfirmText(event.target.value)}
              />
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="fit"
                  disabled={deleteInstance.isPending}
                >
                  Cancel
                </Button>
              </DialogClose>
              <Button
                type="submit"
                variant="destructive"
                size="fit"
                disabled={!canDelete}
              >
                {deleteInstance.isPending && <Spinner />}
                Delete assistant
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
