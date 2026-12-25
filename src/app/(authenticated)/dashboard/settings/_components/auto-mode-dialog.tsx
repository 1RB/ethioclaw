"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import { Spinner } from "~/components/ui/spinner";

interface AutoModeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  onConfirm: () => void;
}

export function AutoModeDialog({
  open,
  onOpenChange,
  isPending,
  onConfirm,
}: AutoModeDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Let it act without asking?</AlertDialogTitle>
          <AlertDialogDescription>
            It will be able to send messages, delete things and spend money
            through your connected apps, including during scheduled tasks. You
            won&apos;t see a request first, and some actions can&apos;t be
            undone. You can switch back at any time.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            className="h-11 pointer-fine:h-9"
            disabled={isPending}
          >
            Keep asking me
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            className="h-11 pointer-fine:h-9"
            disabled={isPending}
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
          >
            {isPending && <Spinner />}
            Act without asking
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
