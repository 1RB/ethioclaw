"use client";

import { trpc } from "~/clients/trpc";
import { AlertDialog } from "~/components/core/confirm-dialog";
import {
  showSuccessToast,
  trpcToastOnError,
} from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";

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
  const deleteCrewMember = trpc.assistant.deleteCrewMember.useMutation({
    onError: trpcToastOnError,
    onSuccess: () => void utils.assistant.listCrew.invalidate(),
  });

  const handleDelete = async () => {
    try {
      await deleteCrewMember.mutateAsync({ id });
      showSuccessToast(`${name} was removed`);
      onDeleted();
    } catch {
      // trpcToastOnError already told the user
    }
  };

  return (
    <AlertDialog
      trigger={
        <Button
          type="button"
          variant="ghost"
          className="text-destructive hover:text-destructive -mx-4 h-11"
        >
          Remove from crew
        </Button>
      }
      title={`Remove ${name}?`}
      description="Their role and instructions are deleted. Past conversations stay as they are."
      confirmLabel="Remove"
      onConfirm={handleDelete}
      isPending={deleteCrewMember.isPending}
    />
  );
}
