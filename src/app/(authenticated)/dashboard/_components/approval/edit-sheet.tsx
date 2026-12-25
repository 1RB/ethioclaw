import type { ReactNode } from "react";
import { ResponsiveSheet } from "~/components/ui/responsive-sheet";
import { GuardedButtons } from "./guarded-buttons";

interface EditSheetProps {
  open: boolean;
  /** It may be opened soon. */
  isAtHand: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  failure: ReactNode;
  buttons: ReactNode;
  /** Another number each time they are there for another try. */
  version: number;
  /** The editor. */
  children: ReactNode;
}

/** The texts of a request to change, where there is no room for that on its card. */
export function EditSheet({
  open,
  isAtHand,
  onOpenChange,
  title,
  failure,
  buttons,
  version,
  children,
}: EditSheetProps) {
  return (
    <ResponsiveSheet
      open={open}
      isAtHand={isAtHand}
      onOpenChange={onOpenChange}
      title={title}
      size="full"
      footer={
        <div className="flex w-full flex-col gap-3">
          {failure}
          <GuardedButtons version={version} className="flex w-full gap-2">
            {buttons}
          </GuardedButtons>
        </div>
      }
    >
      {children}
    </ResponsiveSheet>
  );
}
