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
import { SettingsSection } from "./settings-section";

const CONFIRM_TEXT = "delete my assistant";

export function DangerZone() {
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const router = useRouter();
  const utils = trpc.useUtils();
  const deleteInstance = trpc.trustclaw.deleteInstance.useMutation({
    onError: trpcToastOnError,
  });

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
    <SettingsSection
      title="Delete assistant"
      description="Permanently removes your assistant with its messages, memories, crew, scheduled tasks and app connections."
    >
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
            className="text-destructive hover:text-destructive h-11 pointer-fine:h-9"
          >
            Delete assistant
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete your assistant?</DialogTitle>
            <DialogDescription>
              Messages, memories, crew, scheduled tasks, app connections and
              settings are deleted for good. This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4">
            <Label htmlFor="confirm-delete" className="block leading-normal">
              Type <strong>{CONFIRM_TEXT}</strong> to confirm
            </Label>
            <Input
              id="confirm-delete"
              className="h-11"
              autoComplete="off"
              autoCapitalize="none"
              value={confirmText}
              onChange={(event) => setConfirmText(event.target.value)}
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button
                variant="ghost"
                className="h-11 pointer-fine:h-9"
                disabled={deleteInstance.isPending}
              >
                Cancel
              </Button>
            </DialogClose>
            <Button
              variant="destructive"
              className="h-11 pointer-fine:h-9"
              disabled={
                confirmText !== CONFIRM_TEXT || deleteInstance.isPending
              }
              onClick={() => void handleDelete()}
            >
              {deleteInstance.isPending && <Spinner />}
              Delete assistant
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingsSection>
  );
}
